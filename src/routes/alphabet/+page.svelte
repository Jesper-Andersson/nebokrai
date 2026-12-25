<!-- The alphabet trainer: learning to read Ukrainian letters. The letters stand
     on a wall chart (LetterChart.svelte); the learner switches on groups of them
     to practise and starts a round of twenty prompts (AlphabetDrill.svelte): a
     letter, or a common word spelt with those letters alone, to be answered
     in Latin letters by choosing or by typing, or a letter the other way
     round. A letter missed comes back two prompts later and is asked oftener
     until it is known. The rules are in src/lib/alphabet/drill.ts; what is
     remembered is kept with the flashcards, in this browser and in the
     account when signed in (alphabet.svelte.ts).

     The words are the 1,000 commonest, from the decks of the flashcards
     (/api/review/deck); a word's stress, meaning and recording come from
     /api/words/cards when it is asked. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { RadioGroup, Switch } from 'bits-ui';
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import AlphabetDrill from '#lib/AlphabetDrill.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import KeptNote from '#lib/KeptNote.svelte';
	import LetterChart from '#lib/LetterChart.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { reading } from '#lib/alphabet/answers.ts';
	import {
		MIN_WORDS, ROUND, byChoice, choices, finished, grade, isRight, meets, newRound, nextGroups, step, poolFor, readable,
		type Options, type Pool, type Prompt, type Round
	} from '#lib/alphabet/drill.ts';
	import { wordsToRead, type FirstWord } from '#lib/alphabet/first-words.ts';
	import { countLetters, letterInfo, lettersOf, pair, written } from '#lib/alphabet/letters.ts';
	import { ANKI_DECKS } from '#lib/anki-decks.ts';
	import { RECORDINGS, RECORDINGS_CREDIT } from '#lib/alphabet/recordings.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { silence, takeTurn } from '#lib/turn.ts';
	import { COMMON_DECKS } from '#lib/review/decks.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { bringIntoView, practising } from '#lib/round-layout.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { WhenReady } from '#lib/when-ready.svelte.ts';

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	const alphabet = new Alphabet(review);
	let m = $derived(messagesFor(settings.lang));

	// The words to read: the flashcards' decks of common words up to the
	// thousandth, which the review page fetches too and the server caches.
	const WORD_DECKS = COMMON_DECKS.filter((deck) => deck.to <= 1000).map((deck) => deck.id as string);

	/** How long ?next waits for the account before it starts with what this browser knows. */
	const ACCOUNT_WAIT_MS = 1500;
	/** And how long Start waits for the words, where a round is to have some. */
	const WORDS_WAIT_MS = 4000;
	let here = true;

	onMount(() => {
		alphabet.load();
		review.fetchDecks(WORD_DECKS);
		// The account may know letters learnt on another device
		const loaded = review.load();
		// From today's list on /learn: straight to the letters that come next. Which
		// those are depends on the account's, so they are waited for, but not for long.
		if (page.url.searchParams.has('next')) {
			void Promise.race([loaded, new Promise((done) => setTimeout(done, ACCOUNT_WAIT_MS))]).then(() => {
				if (!here || stage !== 'setup') return;
				// The list counts the printed letters
				alphabet.change({ hand: false });
				startNext();
			});
		}
		return () => (here = false);
	});

	/** Commonest first; null until every deck has come. */
	let words = $derived(
		WORD_DECKS.every((id) => review.common.has(id)) ? WORD_DECKS.flatMap((id) => review.common.get(id) ?? []) : null);

	let options = $derived(alphabet.options);
	let letters = $derived(lettersOf(options.groups));
	let canRead = $derived(words ? readable(words, letters).length : null);

	// --- A round ---

	let stage = $state<'setup' | 'drill' | 'summary'>('setup');
	let round = $state.raw<Round>(newRound());
	/** What the round draws on: fixed when it starts. */
	let pool = $state.raw<Pool>({ letters: [], words: [] });
	let prompt = $state.raw<Prompt | null>(null);
	/** The prompt is a letter being met: shown with its reading, to be asked a little later. */
	let meeting = $state(false);
	let offered = $state.raw<string[]>([]);
	let result = $state.raw<{ correct: boolean; given: string } | null>(null);
	/** Counts the prompts shown, so that each has a drill of its own. */
	let shown = $state(0);

	/** What the dictionary has for the words asked. */
	let cards = $state.raw(new Map<string, WordCard>());
	const asked = new Set<string>();

	async function fetchCard(word: string) {
		if (asked.has(word)) return;
		asked.add(word);
		try {
			const res = await fetch('/api/words/cards', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ words: [word] })
			});
			if (!res.ok) throw new Error(String(res.status));
			const found: WordCard[] = (await res.json()).words;
			cards = new Map([...cards, ...found.map((card) => [card.word, card] as const)]);
		} catch {
			// The word is still asked and answered; only its meaning and recording are missing.
			asked.delete(word);
		}
	}

	// A letter answered rightly goes on by itself, once there was time to read
	// its sound and the recording has ended. Next, or Enter, goes on at once.
	const MOVE_ON_MS = 2500;
	const AFTER_SOUND_MS = 700;
	/** The recording was played again: it waits for Next. */
	let held = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function ask() {
		clearTimeout(timer);
		({ prompt, meet: meeting } = step(round, pool, alphabet.practised, Math.random, options.hand));
		offered = !meeting && byChoice(prompt, options) ? choices(prompt, options.direction, pool, Math.random, options.hand) : [];
		result = null;
		held = false;
		shown += 1;
		if (prompt.kind === 'word') void fetchCard(prompt.item);
		const url = meeting && options.sound ? soundOf(prompt) : undefined;
		if (url) play(url);
	}

	/** The new letter has been looked at: on to the next. */
	function gotIt() {
		if (!prompt || !meeting) return;
		round = meets(round, prompt);
		ask();
		void tick().then(() => bringIntoView(bar));
	}

	// A round with words waits for the decks they come from, or it would be of
	// letters alone; but not for long, as they may not come at all.
	const whenReady = new WhenReady(() => alphabet.ready && (options.content === 'letters' || words !== null), WORDS_WAIT_MS);

	function start() {
		pool = poolFor(options, words ?? []);
		round = newRound();
		stage = 'drill';
		ask();
	}

	/** The group a learner going step by step has not met yet, or null once every letter has been met. */
	let ahead = $derived.by(() => {
		const group = nextGroups(alphabet.practised).at(-1);
		return group && !options.groups.includes(group) ? group : null;
	});

	/** A round on the letters that come next, with the earlier ones not known yet. */
	function startNext() {
		const groups = nextGroups(alphabet.practised);
		if (groups.length) alphabet.change({ groups });
		start();
	}

	let goesOn = $derived(ahead !== null && round.right >= round.asked * 0.7);

	/** Real words the letters met so far spell, shown when a round ends. */
	let canNow = $state.raw<FirstWord[]>([]);

	function stop() {
		clearTimeout(timer);
		void review.sync();
		stage = 'setup';
		prompt = null;
		result = null;
	}

	/** The recording of what is asked: a letter's own, or the word's from the dictionary. */
	function soundOf(of: Prompt): string | undefined {
		return of.kind === 'word' ? (cards.get(of.item)?.audio_url ?? undefined) : RECORDINGS[of.item]?.src;
	}

	// The radio (RadioPlayer.svelte) may be playing: it is turned down while the recording sounds.
	// Nothing is played while muted, so the radio is left as it is too.
	const tellSilent = useTellSilent();
	function play(url: string, ended?: () => void, pressed = false) {
		if (options.muted) return ended?.();
		const unduck = radio.duck();
		let over = false;
		const done = () => {
			if (over) return;
			over = true;
			unduck();
			ended?.();
		};
		const audio = new Audio(url);
		takeTurn(() => {
			audio.pause();
			done();
		});
		const failed = (why?: unknown) => {
			// Its own playing says nothing: a round without a connection would say it at every letter
			if (!over && pressed && !(why instanceof Error && why.name === 'NotAllowedError')) tellSilent('failed');
			done();
		};
		audio.volume = options.volume;
		audio.addEventListener('ended', done);
		audio.addEventListener('error', () => failed());
		audio.play().catch(failed);
	}

	function answer(given: string) {
		if (!prompt || result || meeting) return;
		const correct = isRight(prompt, options, given);
		const after = grade(round, alphabet.practised, prompt, correct);
		round = after.round;
		alphabet.remember(after.progress);
		result = { correct, given };
		const url = soundOf(prompt);
		const moveOn = correct && prompt.kind === 'letter';
		if (!options.sound || !url) {
			if (moveOn) timer = setTimeout(goOn, MOVE_ON_MS);
			return;
		}
		const asked = shown;
		const from = Date.now();
		play(url, () => {
			if (!moveOn || held || shown !== asked || !result) return;
			clearTimeout(timer);
			timer = setTimeout(goOn, Math.max(MOVE_ON_MS - (Date.now() - from), AFTER_SOUND_MS));
		});
	}

	function goOn() {
		clearTimeout(timer);
		if (stage !== 'drill' || !result) return;
		if (finished(round)) {
			// The day counts as practised (/learn's weekly goal); a round stopped part way does not.
			// The round's letters go to the account with it
			review.finishLetterRound(Date.now());
			canNow = wordsToRead(alphabet.practised, pool.letters, Math.random);
			stage = 'summary';
			sendFinished('alphabet');
			prompt = null;
			result = null;
		} else {
			ask();
			void tick().then(() => bringIntoView(bar));
		}
	}

	/** The bar over the round: the next letter is brought back under it. */
	let bar: HTMLElement | undefined = $state();

	onMount(() => () => {
		silence();
		clearTimeout(timer);
	});

	function forget() {
		if (confirm(m.alphabet.forgetConfirm)) alphabet.forget();
	}

	// A segment's value is one of the choices' own; alphabet.change reads it as it reads storage.
	const set = (name: 'answer' | 'direction' | 'content') => (value: string) =>
		alphabet.change({ [name]: value } as Partial<Options>);

	// The choices are folded away until asked for; closed, their line says how they are set.
	let optionsOpen = $state(false);
	let setAs = $derived(
		[
			m.alphabet.answer[options.answer],
			...(options.hand ? [m.alphabet.style.hand] : []),
			options.direction === 'read' ? m.alphabet.content[options.content] : m.alphabet.direction.write,
			m.alphabet.soundIs[options.sound && !options.muted ? 'on' : 'off']
		].join(' · '));
</script>

<PageMeta title="{m.meta.title.alphabet} · {m.meta.site}" description={m.meta.alphabet} />

<!-- How loud the recordings are played: beside the choices, and again over a
     round, where a recording too loud or too quiet is noticed. In steps of a
     hundredth, since the quiet end is where it is set. Not where the browser
     leaves the volume to the device's own buttons (iOS). -->
{#snippet volume()}
	<span class="volume" class:muted={options.muted}>
		<!-- Mutes and brings the sound back at the volume it had -->
		<button
			type="button"
			class="ui-icon-btn mute"
			aria-pressed={options.muted}
			aria-label={m.alphabet.mute}
			title={m.alphabet.mute}
			onclick={() => alphabet.change({ muted: !options.muted })}
		>
			<Icon name={options.muted ? 'speaker-off' : 'speaker'} size={18} />
		</button>
		{#if radio.canSetVolume}
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				aria-label={m.radio.volume}
				value={options.volume}
				oninput={(event) => alphabet.change({ volume: event.currentTarget.valueAsNumber, muted: false })}
			/>
		{/if}
	</span>
{/snippet}

<div class="ui-page page" class:wide={stage === 'setup'}>
	{#if stage === 'drill'}
		<!-- One line over the round. It had the page's title, a count, and three
		     counters that began at nought; the bar says how far, and the score
		     is given when the round ends. -->
		<h1 class="ui-sr-only">{m.pageTitle.alphabet}</h1>
		<div class="ui-round-bar bar" bind:this={bar} {@attach practising}>
			<div
				class="progress"
				role="progressbar"
				aria-label={m.pageTitle.alphabet}
				aria-valuemin="0"
				aria-valuemax={ROUND}
				aria-valuenow={round.asked}
				aria-valuetext={m.alphabet.count(round.asked, ROUND)}
			>
				<span style:width="{(round.asked / ROUND) * 100}%"></span>
			</div>
			{@render volume()}
			<button type="button" class="ui-btn" onclick={stop} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
	{:else}
		<h1 class="ui-title">{m.pageTitle.alphabet}</h1>
	{/if}

	{#if stage === 'setup'}
		<p class="lead">
			{m.alphabet.lead}
			<span class="onward">{m.alphabet.onward} <a href={linkTo('/common-words')}>{m.alphabet.onwardGo}</a>.</span>
		</p>

		<!-- Start first, under the lead: until 2026-12-18 it stood after three
		     choices and the volume, and a learner on a first day had to read
		     "Cyrillic" and "Latin" before anything could be tried. The choices as
		     they are set suit a first round, so beside it they are folded away
		     under a button that says how they stand. -->
		<div class="begin no-print">
			<button type="button" class="ui-btn ui-btn-primary start" disabled={!letters.length} aria-busy={whenReady.waiting !== null} onclick={() => whenReady.press('start', () => stage === 'setup' && start())}>
				{m.alphabet.start(countLetters(letters))}
			</button>
			<button
				type="button"
				class="fold"
				class:open={optionsOpen}
				aria-expanded={optionsOpen}
				aria-controls="alphabet-options"
				onclick={() => (optionsOpen = !optionsOpen)}
			>
				<span>
					<b>{m.alphabet.options}</b>
					<span class="set">{setAs}</span>
				</span>
				<Icon name="chevron-down" size={18} />
			</button>
		</div>
		<!-- Said only when words were asked for and cannot be given: otherwise a round of letters would come unexplained.
		     Beside Start, not in the fold, where it would go unread. -->
		{#if letters.length && options.direction === 'read' && options.content !== 'letters' && canRead !== null && canRead < MIN_WORDS}
			<p class="muted" role="status">{m.alphabet.wordsTooFew(canRead)}</p>
		{/if}

		<section class="ui-card setup no-print" id="alphabet-options" aria-label={m.alphabet.options} hidden={!optionsOpen}>
			<div class="choices">
				<div class="choice">
					<h2 class="name" id="alphabet-answer">{m.alphabet.answerLabel}</h2>
					<RadioGroup.Root
						class="ui-segmented"
						orientation="horizontal"
						aria-labelledby="alphabet-answer"
						value={options.answer}
						onValueChange={set('answer')}
					>
						<RadioGroup.Item class="ui-segment" value="choice">{m.alphabet.answer.choice}</RadioGroup.Item>
						<RadioGroup.Item class="ui-segment" value="type">{m.alphabet.answer.type}</RadioGroup.Item>
					</RadioGroup.Root>
				</div>
				<div class="choice">
					<h2 class="name" id="alphabet-direction">{m.alphabet.directionLabel}</h2>
					<RadioGroup.Root
						class="ui-segmented"
						orientation="horizontal"
						aria-labelledby="alphabet-direction"
						value={options.direction}
						onValueChange={set('direction')}
					>
						<RadioGroup.Item class="ui-segment" value="read">{m.alphabet.direction.read}</RadioGroup.Item>
						<RadioGroup.Item class="ui-segment" value="write">{m.alphabet.direction.write}</RadioGroup.Item>
					</RadioGroup.Root>
				</div>
				{#if options.direction === 'read'}
					<div class="choice">
						<h2 class="name" id="alphabet-content">{m.alphabet.contentLabel}</h2>
						<RadioGroup.Root
							class="ui-segmented"
							orientation="horizontal"
							aria-labelledby="alphabet-content"
							value={options.content}
							onValueChange={set('content')}
						>
							<RadioGroup.Item class="ui-segment" value="letters">{m.alphabet.content.letters}</RadioGroup.Item>
							<RadioGroup.Item class="ui-segment" value="words">{m.alphabet.content.words}</RadioGroup.Item>
							<RadioGroup.Item class="ui-segment" value="both">{m.alphabet.content.both}</RadioGroup.Item>
						</RadioGroup.Root>
					</div>
				{/if}
			</div>

			<div class="go">
				<label class="switch">
					<Switch.Root
						class="ui-switch"
						aria-labelledby="alphabet-sound"
						checked={options.sound}
						onCheckedChange={(sound) => alphabet.change({ sound })}
					>
						<Switch.Thumb class="ui-switch-thumb" />
					</Switch.Root>
					<span id="alphabet-sound">{m.alphabet.sound}</span>
				</label>
				{@render volume()}
			</div>
		</section>

		<LetterChart
			label={m.alphabet.letters}
			progress={alphabet.practised}
			hand={options.hand}
			chosen={options.groups}
			onhand={(hand) => alphabet.change({ hand })}
			onchoose={(groups) => alphabet.change({ groups })}
			onplay={(url) => play(url, undefined, true)}
		/>

		<p class="muted kept no-print">
			{m.alphabet.anki.use}
			<a href={ANKI_DECKS.alphabet}>{m.alphabet.anki.letters}</a>
			{m.alphabet.anki.and} <a href={ANKI_DECKS.handwriting}>{m.alphabet.anki.handwriting}</a>.
		</p>
		<p class="muted kept no-print">
			{m.alphabet.recordings}
			<a href={RECORDINGS_CREDIT.category}>{RECORDINGS_CREDIT.author}</a>,
			<a href={RECORDINGS_CREDIT.licenceUrl}>{RECORDINGS_CREDIT.licence}</a>, {m.alphabet.commons}.
			{m.alphabet.recordingsCut}
			{#if Object.keys(alphabet.progress).length || Object.keys(alphabet.hand).length}
				<button type="button" class="link" onclick={forget}>{m.alphabet.forget}</button>
			{/if}
		</p>
		<KeptNote />
	{:else if stage === 'drill' && prompt}
		{#key shown}
			<AlphabetDrill
				{prompt}
				direction={options.direction}
				hand={options.hand}
				choice={byChoice(prompt, options)}
				{offered}
				{meeting}
				{result}
				card={prompt.kind === 'word' ? cards.get(prompt.item) : undefined}
				sound={soundOf(prompt)}
				check={(typed) => prompt !== null && isRight(prompt, options, typed)}
				onanswer={answer}
				onnext={meeting ? gotIt : goOn}
				onplay={(url) => {
					held = true;
					clearTimeout(timer);
					play(url, undefined, true);
				}}
			/>
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end no-print">
			<h2 tabindex="-1" aria-describedby="alphabet-score" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="alphabet-score">{m.alphabet.score(round.right, round.asked)} {m.alphabet.best(round.best)}</p>
			{#if canNow.length}
				<h3 class="ui-label">{m.alphabet.canRead}</h3>
				<ul class="read">
					{#each canNow as { word, meaning } (word)}
						<li><a href={linkTo(wordPath(word))} class:hand={options.hand} lang="uk">{word}</a><span lang="en">{meaning}</span></li>
					{/each}
				</ul>
			{/if}
			{#if round.missed.length}
				<h3 class="ui-label">{m.alphabet.missed}</h3>
				<ul class="missed">
					{#each round.missed as missed (missed.kind + missed.item)}
						<li>
							{#if missed.kind === 'letter'}
								{@const info = letterInfo(missed.item)}
								<span class="letter" lang="uk">{pair(missed.item)}</span>
								{#if options.hand}<span class="letter hand" lang="uk" aria-hidden="true">{written(missed.item)}</span>{/if}
								<span>{info?.latin || m.alphabet.sign[missed.item]}</span>
							{:else}
								<Headword text={cards.get(missed.item)?.headword ?? missed.item} size="sm" href={wordPath(missed.item)} />
								<span>{reading(missed.item)}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="muted">{m.alphabet.allRight}</p>
			{/if}
			<div class="answers">
				<button type="button" class="ui-btn" onclick={stop}>{m.alphabet.back}</button>
				<!-- On to new letters once most of these came right; before that another round is the better one -->
				<button type="button" class={['ui-btn', { 'ui-btn-primary': !goesOn }]} onclick={start}>{m.alphabet.again}</button>
				{#if ahead}
					<button type="button" class={['ui-btn', { 'ui-btn-primary': goesOn }]} onclick={startNext}>
						{m.alphabet.nextLetters(m.alphabet.group[ahead].name)} <Icon name="arrow-right" size={16} />
					</button>
				{/if}
			</div>
			<!-- Its file comes when it is needed: the lessons' names are in it -->
			{#await import('#lib/learn/NextToday.svelte') then { default: NextToday }}<NextToday />{:catch}{/await}
		</section>
	{/if}
</div>

{#if stage !== 'drill'}<FeatureList end="wide" />{/if}

<style>
	.page {
		display: grid;
		/* One column, never wider than the screen: something too wide inside it
		   wraps or shrinks instead of pushing the card past the edge */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	/* The letters need the room of a dictionary page: eight to a row beside their group's name */
	.page.wide {
		gap: 0.75rem;
		max-width: var(--frame-width);
	}

	.progress {
		flex: 1 1 7rem;
		height: 0.6rem;
		overflow: hidden;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
	}

	.progress span {
		display: block;
		height: 100%;
		background: var(--accent);
		transition: width 0.3s;
	}

	@media (prefers-reduced-motion: reduce) {
		.progress span {
			transition: none;
		}
	}

	p,
	h2,
	h3,
	ul {
		margin: 0;
	}

	.lead {
		color: var(--on-page);
	}

	/* The way on for a reader who has the letters already */
	.onward a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	/* The recordings' reader and licence are links: without a line under them
	   nothing said so, since they take the colour of the words around them */
	.muted a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* Start, large enough to be the first thing seen and pressed, and beside
	   it how a round is asked; on a phone it takes the line and that goes under it */
	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	.start {
		flex: 0 1 17rem;
		justify-content: center;
		padding: 0.7rem 2rem;
		font-size: var(--text-lg);
	}

	@media (max-width: 30rem) {
		.start {
			flex-basis: 100%;
		}
	}

	.setup,
	.end {
		display: grid;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
	}

	/* `display: grid` above would show what `hidden` hides */
	.setup[hidden] {
		display: none;
	}

	.fold {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: start;
		cursor: pointer;
	}

	.fold > span {
		display: grid;
		gap: 0.1rem;
	}

	.fold b {
		font-weight: 600;
	}

	.fold .set {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.fold :global(svg) {
		flex: none;
		color: var(--on-page);
		transition: transform var(--duration);
	}

	.fold.open :global(svg) {
		transform: rotate(180deg);
	}

	.end {
		gap: 1rem;
		padding: 1.25rem;
		justify-items: center;
		text-align: center;
	}

	/* The three choices side by side, each under its name; on a phone they wrap */
	/* The choices share the card's width between them, two or three abreast;
	   on a phone each takes a line of its own */
	.choices {
		display: grid;
		/* never wider than the card, though 13rem is when the text is made large */
		grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
		gap: 0.75rem 1rem;
	}

	.choice {
		display: grid;
		gap: 0.35rem;
		min-width: 0;
	}

	/* A choice's name: as .ui-label is set, without its rule running to the edge */
	.name {
		color: var(--ink-2);
		font-family: var(--font-heading);
		font-size: var(--text-md);
		font-weight: 700;
	}

	/* The sound's switch, then how loud it is */
	.go {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
	}

	.switch {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font-size: var(--text-sm);
	}

	/* How loud the recordings are: set as the radio's is (RadioPlayer.svelte) */
	.volume {
		display: flex;
		align-items: center;
		gap: 0.2rem;
		color: var(--muted);
	}

	/* Not the pressed look of an icon button: the crossed speaker says it */
	.volume .mute[aria-pressed='true'] {
		background: none;
		color: var(--muted);
	}

	/* As tall as the mute button beside it, so that a finger finds it; the
	   track is drawn in the middle as before */
	.volume input {
		width: 6.5rem;
		height: 2.25rem;
		margin: 0;
		accent-color: var(--accent);
	}

	@media (pointer: coarse) {
		.volume input {
			height: 2.75rem;
		}
	}

	/* A phone: how far, how loud and Stop on one line */
	@media (max-width: 600px) {
		.bar .progress {
			flex-basis: 3rem;
		}

		.bar .volume input {
			width: 4rem;
		}
	}

	/* Muted: the volume stays where it was, greyed until the sound comes back */
	.volume.muted input {
		opacity: 0.4;
	}


	.kept {
		color: var(--on-page);
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	.end h2:focus {
		outline: none;
	}

	.end h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.end .ui-label {
		width: 100%;
	}

	/* A word over its meaning, five in a line where there is room */
	.read {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 1.4rem;
		padding: 0;
		list-style: none;
	}

	.read li {
		display: grid;
		justify-items: center;
	}

	.read a {
		color: var(--ink);
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
		text-decoration: none;
	}

	.read a:hover {
		text-decoration: underline;
	}

	.read span {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.missed {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 1.5rem;
		padding: 0;
		list-style: none;
	}

	.missed li {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}

	.missed .letter {
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
	}

	.read .hand,
	.missed .hand {
		font-family: var(--font-hand);
		/* Its small letters are half the height of the printed ones */
		font-size: calc(var(--headword-sm) * 1.6);
		font-weight: 400;
		line-height: 1.1;
	}

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
