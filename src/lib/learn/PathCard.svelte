<!-- The levelled path at the top of /learn (src/lib/path.ts), as the user
     picked it in Figma on 2026-11-17 ("Card A"): the stage being worked
     towards in the heading serif, how many of its steps are done, one button
     for the next step, and the six stages as a bar. "All stages" opens the
     list under it: each stage with what it asks for, the current one on a
     soft panel, a ✓ for a step done and a link for one still open. At the
     foot, the placement test, to take or take again.

     While the letters are the step, a learner who reads Cyrillic already can
     say so under the button, as on the newcomer's first card: a learner who
     has reviewed a word no longer sees that card, and was held at stage 1.

     The stage reached last offers its check (/check) until it has been taken, and
     the list has a link to the check of each stage reached.

     A stage once reached stays reached. That is kept in this browser, and
     only once the coverage table is here: before it, a stage that asks for
     coverage would look met for a moment and be kept as reached. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, type Snippet } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import StageBar from '#lib/learn/StageBar.svelte';
	import { checkPath, isCheck, type CheckId } from '#lib/check/ids.ts';
	import { goText, openText, stepText } from '#lib/learn/path-text.ts';
	import { REACHED_KEY, readReached } from '#lib/learn/start.ts';
	import { STAGE_IDS, grammarHolds, learnerInput, pathOf, reachedStages, workingStage, type PathInput, type TextRead } from '#lib/path.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		now,
		ready,
		offered,
		letters,
		texts,
		onskipletters,
		onhide,
		underToday = false,
		title,
		children
	}: {
		now: number;
		ready: boolean;
		/** The grammar rules that have sentences. */
		offered: readonly string[];
		letters: PathInput['letters'];
		/** The stories read, or null where there are none to read. */
		texts: readonly TextRead[] | null;
		/** The learner reads the letters already (Alphabet.skip). */
		onskipletters?: () => void;
		/** Puts the path away for good: /learn shows it when asked for, and at the first two stages until hidden. */
		onhide?: () => void;
		/** Today's list stands over it and holds the one blue button: the card then only says how far. */
		underToday?: boolean;
		/** Another heading, and a card of the page's own in place of the stage: today's list (TodayCard.svelte). */
		title?: string;
		children?: Snippet;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	/** The stages this browser has kept as reached. */
	let kept = $state<string[]>([]);
	let open = $state(false);

	onMount(() => {
		kept = readReached();
		// The coverage criteria need the table, a word card or not
		review.fetchFrequency();
	});

	let input = $derived(learnerInput({
		cards: review.cards, common: review.common, frequency: review.frequency, letters, start: review.start,
		offered, placed: review.placedLessons, placedAt: review.placedAt, texts, now
	}));
	let path = $derived(pathOf(input, kept));
	let working = $derived(workingStage(path));
	let reachedCount = $derived(path.stages.filter((stage) => stage.reached).length);
	let allReached = $derived(reachedCount === path.stages.length);
	let stepsDone = $derived(working.criteria.filter((c) => c.done).length);

	/** What to keep: the stages reached now, once every criterion can be judged. */
	let toKeep = $derived(ready && review.frequency ? reachedStages(path, kept) : kept);
	$effect(() => {
		if (toKeep.length === kept.length) return;
		try {
			localStorage.setItem(REACHED_KEY, JSON.stringify(toKeep));
		} catch {
			// Storage blocked: reached again from the cards next time
		}
	});

	let step = $derived(path.next?.criterion ?? null);
	/** The words of the stage's next deck, counted: "0 of 2 steps done" was all that two weeks and 140 words showed (2026-12-22). */
	let words = $derived(working.criteria.find((c) => c.kind === 'deck' && !c.done));
	/** And its lessons, those of the stages before it counted in. */
	let lessons = $derived(working.criteria.find((c) => c.kind === 'lessons' && !c.done));
	/** The next step is a lesson's second round, which has to wait for tomorrow. */
	let waits = $derived(step?.again === 'tomorrow');
	/** The checks taken, and the one to offer: of the stage reached last, until it has been taken. */
	let checks = $derived(review.progress.checks?.stages ?? {});
	let toCheck = $derived<CheckId | null>(path.current && isCheck(path.current) && !checks[path.current] ? path.current : null);
	let hasPlacement = $derived((review.progress.placement?.results.length ?? 0) > 0);
	let barLabel = $derived(
		allReached ? m.path.allReached(STAGE_IDS.length) : m.path.progress(working.n, STAGE_IDS.length, stepsDone, working.criteria.length));
</script>

<section class="part" aria-labelledby="learn-path">
	<div class="head">
		<h2 id="learn-path">{title ?? m.path.title}</h2>
		<span class="links">
			<button type="button" class="more" aria-expanded={open} aria-controls="learn-stages" onclick={() => (open = !open)}>
				{open ? m.path.hideStages : m.path.allStages}
				<Icon name={open ? 'x' : 'arrow-right'} size={16} />
			</button>
			{#if onhide}<button type="button" class="more" onclick={onhide}>{m.learn.plan.hide}</button>{/if}
		</span>
	</div>
	{#if children}
		{@render children()}
	{:else}
	<div class="ui-card card" aria-busy={!ready}>
		<div class="name">
			<p class="stage">{m.path.stage[working.id]}</p>
			<p class="muted">{ready ? barLabel : '–'}</p>
			{#if ready && words}<p class="muted">{m.path.words(words.have, words.need, words.learning ?? 0)}</p>{/if}
			{#if ready && lessons}<p class="muted">{m.path.lessonsDone(lessons.have, lessons.need)}</p>{/if}
			<!-- Nothing else is left of the stage today: when it goes on, and the button reviews meanwhile -->
			{#if ready && waits && step}<p class="holds">{openText(m, step, input.lessons)}</p>{/if}
			{#if ready && !allReached && grammarHolds(working)}<p class="holds">{m.path.grammarHolds}</p>{/if}
			{#if ready && toCheck}<p class="holds"><a href={linkTo(checkPath(toCheck))}>{m.check.offer(m.path.stage[toCheck])}</a></p>{/if}
		</div>
		<div class="go">
			{#if ready && underToday}
				{#if step?.kind === 'letters' && onskipletters}
					<button type="button" class="skip" onclick={onskipletters}>{m.learn.first.letters.skip}</button>
				{/if}
			{:else if ready && step && !waits}
				<a class="ui-btn ui-btn-primary" href={linkTo(step.href)}>{goText(m, step, input.lessons)} <Icon name="arrow-right" size={16} /></a>
				{#if step.kind === 'letters' && onskipletters}
					<button type="button" class="skip" onclick={onskipletters}>{m.learn.first.letters.skip}</button>
				{/if}
			{:else if ready}
				<a class="ui-btn ui-btn-primary" href={linkTo('/review')}>{m.path.keepGoing} <Icon name="arrow-right" size={16} /></a>
			{/if}
		</div>
		<div class="bar"><StageBar reached={ready ? reachedCount : 0} stages={STAGE_IDS.length} label={barLabel} /></div>
	</div>
	{/if}

	{#if open}
		<div class="ui-card list" id="learn-stages">
			<ol class="stages">
				{#each path.stages as stage (stage.id)}
					{@const current = !allReached && stage.id === working.id}
					{@const following = !allReached && stage.n === working.n + 1}
					<li class={['st', { cur: current }]}>
						<h3>
							{m.path.stage[stage.id]}
							<small>{stage.reached ? m.path.done : current ? m.path.now : following ? m.path.next : ''}</small>
						</h3>
						{#if current}
							<ul class="steps">
								{#each stage.criteria as criterion (criterion.kind + criterion.key)}
									<li>
										{#if criterion.done}
											<span class="tick" aria-hidden="true">✓</span>
											<span>{stepText(m, criterion)}<span class="ui-sr-only"> ({m.path.done})</span></span>
										{:else}
											<span class="open" aria-hidden="true">–</span>
											<a href={linkTo(criterion.href)}>{openText(m, criterion, input.lessons)}</a>
										{/if}
									</li>
								{/each}
							</ul>
						{:else if following}
							<ul class="steps muted">
								{#each stage.criteria as criterion (criterion.kind + criterion.key)}
									<li>{stepText(m, criterion)}</li>
								{/each}
							</ul>
						{/if}
						{#if isCheck(stage.id) && (stage.reached || current)}
							{@const result = checks[stage.id]}
							<a class="check" href={linkTo(checkPath(stage.id))} aria-label="{result ? m.check.taken(result.right, result.total) : m.check.take}: {m.path.stage[stage.id]}"
								>{result ? m.check.taken(result.right, result.total) : m.check.take}</a>
						{/if}
					</li>
				{/each}
			</ol>
		</div>
		<a class="retake" href={linkTo('/placement')}>{hasPlacement ? m.path.retakeTest : m.path.takeTest}</a>
	{/if}
</section>

<style>
	.part {
		display: grid;
		gap: 0.6rem;
	}

	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
	}

	/* As VocabularyCard's heading */
	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.links {
		display: inline-flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.4rem 1.1rem;
	}

	.more {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}

	/* The stage and its count, the button beside them, and the bar across */
	.card {
		display: grid;
		grid-template-areas: 'name go' 'bar bar';
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.8rem 1.25rem;
		padding: 0.9rem 1rem;
	}

	.name {
		grid-area: name;
	}

	/* The button, and under it the letters' skip when they are the step */
	.go {
		display: grid;
		grid-area: go;
		justify-items: center;
		gap: 0.4rem;
	}

	/* As the skip on the newcomer's first card (routes/learn/+page.svelte) */
	.skip {
		padding: 0.1rem 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	@media (hover: hover) {
		.skip:hover {
			color: var(--ink);
		}
	}

	.bar {
		grid-area: bar;
	}

	.name p {
		margin: 0;
	}

	.stage {
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: var(--headword-md);
		line-height: 1.15;
	}

	.name .holds {
		margin-top: 0.4rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The list of stages, under the card */
	.list {
		padding: 0.4rem 1rem;
	}

	.stages {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.st {
		display: grid;
		gap: var(--gap-inline);
		padding-block: 0.9rem;
		border-top: 1px solid var(--border);
	}

	.st:first-child {
		border-top: 0;
	}

	/* The stage being worked towards, on a soft panel reaching the card's edges */
	.st.cur {
		margin-inline: -0.6rem;
		padding-inline: 0.6rem;
		border-top-color: transparent;
		border-radius: var(--radius-md);
		background: var(--accent-soft);
	}

	.st.cur + .st {
		border-top-color: transparent;
	}

	h3 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: var(--text-xl);
		font-weight: 400;
	}

	h3 small {
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.steps {
		display: grid;
		gap: var(--gap-tight);
		margin: 0;
		padding: 0;
		font-size: var(--text-sm);
		list-style: none;
	}

	.steps li {
		display: flex;
		gap: var(--gap-inline);
	}

	.tick,
	.open {
		flex: none;
		width: 1rem;
	}

	.tick {
		color: var(--right);
		font-weight: 700;
	}

	.open {
		color: var(--muted);
	}

	.steps a,
	.holds a,
	.check,
	.retake {
		color: var(--accent);
	}

	.check,
	.retake {
		justify-self: start;
		font-size: var(--text-sm);
	}

	/* On a phone the button goes under the bar, the width of the card */
	@media (max-width: 640px) {
		.card {
			grid-template-areas: 'name' 'bar' 'go';
			grid-template-columns: minmax(0, 1fr);
		}

		.go :global(.ui-btn) {
			box-sizing: border-box;
			justify-content: center;
			width: 100%;
		}
	}
</style>
