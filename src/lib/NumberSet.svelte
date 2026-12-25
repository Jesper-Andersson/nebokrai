<!-- One page of the numbers (/numbers/time, numbers/sets.ts): how it works in a
     few lines, the lists to hear, and a round of ten when asked for.

       Numbers, dates, time and prices · 6 of 7
       Telling the time
       The hour is an ordinal: «сьома» …
       [Practise ten]   (o) Ask by ear
       The hours
       (play)  пе́рша годи́на     1:00
       …
       [Play all]

     The practice stands above the lists, unlike the first phrases': the lists
     are long, and one who knows the numbers comes for the practice. In a round
     (NumberRound.svelte) one is heard and answered in figures. As with the
     phrases, a practised page comes back on later days (returns.ts). -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { Switch } from 'bits-ui';
	import HearList from '#lib/HearList.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import NumberRound from '#lib/NumberRound.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PlayAll from '#lib/PlayAll.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { linkTo } from '#lib/link.ts';
	import { Listening } from '#lib/listening.svelte.ts';
	import {
		NUMBER_SETS, NUMBER_SET_IDS, ROUND, newNumberRound, numberPath, numberReturns, numbersAfter,
		type NumberProgress, type NumberSetId
	} from '#lib/numbers/sets.ts';
	import { NUMBERS_SPOKEN } from '#lib/numbers/spoken.ts';
	import { keepPhrases } from '#lib/keep-phrases.ts';
	import { answered, type Round } from '#lib/phrases.ts';
	import { introPath } from '#lib/practice/intros.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	let { id, sounds, spoken = NUMBERS_SPOKEN }: {
		id: NumberSetId;
		/** By line: its recording, null for none; a line the dictionary lacks is not there. */
		sounds: Record<string, string | null>;
		/** The computer voice's files; without a connection, those kept here. */
		spoken?: Readonly<Record<string, string>>;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	let set = $derived(NUMBER_SETS[id]);
	let name = $derived(m.numbers.name[id]);
	let following = $derived(numbersAfter(id));
	/** For the lists, and for what a round asks, which "Play all" leaves alone. */
	const tellSilent = useTellSilent();
	// svelte-ignore state_referenced_locally
	const listening = new Listening(radio, () => set.parts.flatMap((part) => [...part.items]), () => sounds, tellSilent, spoken);
	// svelte-ignore state_referenced_locally
	const asking = new Listening(radio, () => set.pool, () => sounds, tellSilent, spoken);

	let progress = $derived((review.progress.numbers?.sets ?? {}) as NumberProgress);
	// Set in the browser: until then nothing is due
	let today = $state(0);
	let isDue = $derived(today > 0 && numberReturns.due(progress, today).includes(id));
	let left = $derived(numberReturns.daysLeft(progress, id, today));

	// --- By ear, or in writing ---

	const EAR_KEY = 'numbers-by-ear';
	let byEar = $state(true);

	function setByEar(on: boolean) {
		byEar = on;
		try {
			localStorage.setItem(EAR_KEY, on ? '1' : '0');
		} catch {
			// The choice lasts until the page is closed
		}
	}

	onMount(() => {
		today = dayNumber(Date.now());
		// The account may know pages practised on another device
		void review.load();
		if (!review.offline) {
			const lines = [...set.parts.flatMap(({ items }) => [...items]), ...set.pool];
			void keepPhrases(lines.flatMap(({ word, text }) => (sounds[word] ? [] : [text])), NUMBERS_SPOKEN);
		}
		try {
			byEar = localStorage.getItem(EAR_KEY) !== '0';
		} catch {
			// Storage blocked: they are heard
		}
		const stops = [listening.start(), asking.start()];
		return () => stops.forEach((stop) => stop());
	});

	// --- The round ---

	let round = $state.raw<Round | null>(null);
	let over = $derived(round !== null && round.queue.length === 0);
	/** What was asked on this visit, so that another round brings others. */
	const asked = new Set<string>();
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		listening.hush();
		asking.hush();
		round = newNumberRound(id, asked, Math.random);
		for (const { word } of round.queue) asked.add(word);
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
	}

	function answer(right: boolean) {
		if (!round) return;
		round = answered(round, right);
		if (round.queue.length) return;
		// The page may have been open since yesterday
		today = dayNumber(Date.now());
		const after = numberReturns.practised(progress, id, today);
		if (after !== progress) review.changeProgress('numbers', withSets(review.progress.numbers, after, Date.now()), false);
		// Also when practised before its day, which leaves the set as it was
		review.finishRound(Date.now());
	}

	function backToList() {
		asking.hush();
		returned = true;
		round = null;
	}

	const takeBack = (button: HTMLElement) => {
		if (returned) button.focus();
		returned = false;
	};
</script>

<PageMeta title="{m.numbers.title[id]} · {m.meta.site}" description={m.numbers.description[id]} />

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="note"><a href={linkTo('/numbers')}>{m.pageTitle.numbers}</a> · {m.topics.place(NUMBER_SET_IDS.indexOf(id) + 1, NUMBER_SET_IDS.length)}</p>
		<h1 class="ui-title">{name}</h1>
		{#if isDue && !round}<p class="lead">{m.numbers.again}</p>{/if}
	</header>

	{#if !round}
		<div class="begin no-print">
			<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>{m.numbers.practise(ROUND)}</button>
			{#if asking.heard.length}
				<label class="switch">
					<Switch.Root class="ui-switch" aria-labelledby="numbers-ear" checked={byEar} onCheckedChange={setByEar}>
						<Switch.Thumb class="ui-switch-thumb" />
					</Switch.Root>
					<span id="numbers-ear">{m.numbers.byEar}</span>
				</label>
			{/if}
		</div>

		<section class="ui-card tips" aria-labelledby="numbers-know">
			<h2 class="ui-label" id="numbers-know">{m.stress.know}</h2>
			<ul>
				{#each m.numbers.tips[id] as tip (tip)}<li><Mixed text={tip} /></li>{/each}
			</ul>
			{#if id === 'prices' && !review.offline}
				<p><a href={linkTo(introPath('numbers'))}>{m.numbers.grammar}</a></p>
			{/if}
		</section>

		<div><PlayAll {listening} play={m.phrases.playAll} stop={m.phrases.stopAll} /></div>
		{#each set.parts as part (part.id)}
			<section aria-labelledby="part-{part.id}">
				<h2 class="ui-label" id="part-{part.id}">{m.numbers.part[part.id]}</h2>
				<HearList items={part.items} {listening} name={part.id} href={(line) => (line.word in sounds ? wordPath(line.word) : undefined)} />
			</section>
		{/each}
		{#if listening.voiced}
			{@const say = review.offline ? m.offlinePhrases : m.numbers}
			<p class="note no-print">{listening.mute ? say.noVoice : say.voice}</p>
		{:else if listening.made}
			<p class="note no-print">{m.numbers.made}</p>
		{/if}
		{#if !review.offline}<p class="note no-print"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>{/if}

		{#if following}
			<p><a class="ui-btn" href={linkTo(numberPath(following))}>{m.phrases.next(m.numbers.name[following])} <Icon name="arrow-right" size={16} /></a></p>
		{/if}
	{:else if !over}
		<NumberRound {id} {round} listening={asking} {byEar} onanswer={answer} onstop={backToList} />
	{:else}
		<RoundEnd {round} listening={asking} describedby="numbers-return">
			<p id="numbers-return">{left === null ? m.numbers.finished : m.numbers.returns(left)}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={backToList}>{m.numbers.back}</button>
				<button type="button" class={['ui-btn', { 'ui-btn-primary': !following }]} onclick={practise}>{m.alphabet.again}</button>
				{#if following}
					<a class="ui-btn ui-btn-primary" href={linkTo(numberPath(following))}>
						{m.phrases.next(m.numbers.name[following])} <Icon name="arrow-right" size={16} />
					</a>
				{/if}
			</div>
		</RoundEnd>
	{/if}
</div>

{#if !review.offline && (!round || over)}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p,
	h2,
	ul {
		margin: 0;
	}

	/* A part's name stands clear of its first row, and further from the part before it */
	section > .ui-label {
		margin-bottom: 0.3rem;
	}

	section + section {
		margin-top: 0.75rem;
	}

	.note {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	.note a,
	.tips a {
		display: inline-block;
		min-height: 1.5rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.begin,
	.buttons {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.buttons {
		gap: 0.6rem;
	}

	/* A link counts its padding beside its height where a button does not */
	.begin .ui-btn,
	.buttons .ui-btn {
		box-sizing: border-box;
		min-height: 2.75rem;
	}

	.switch {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.tips {
		display: grid;
		gap: 0.6rem;
		padding: 1rem 1.25rem;
	}

	.tips ul {
		display: grid;
		gap: 0.5rem;
		padding-inline-start: 1.1rem;
	}

	a.ui-btn {
		text-decoration: none;
	}
</style>
