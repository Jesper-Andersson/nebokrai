<!-- The alphabet trainer: learning to read Ukrainian letters. The letters stand
     in six groups (LetterChart.svelte); the learner switches on the groups to
     practise and starts a round of twenty prompts (AlphabetDrill.svelte): a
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
	import { RadioGroup, Switch } from 'bits-ui';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import AlphabetDrill from '#lib/AlphabetDrill.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import LetterChart from '#lib/LetterChart.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { reading } from '#lib/alphabet/answers.ts';
	import {
		MIN_WORDS, ROUND, byChoice, choices, finished, grade, isRight, knownAmong, newRound, next, nextGroups, poolFor, readable,
		type Options, type Pool, type Prompt, type Round
	} from '#lib/alphabet/drill.ts';
	import { wordsToRead, type FirstWord } from '#lib/alphabet/first-words.ts';
	import { ALPHABET_LETTERS, countLetters, letterInfo, lettersOf, pair, type GroupId } from '#lib/alphabet/letters.ts';
	import { RECORDINGS, RECORDINGS_CREDIT } from '#lib/alphabet/recordings.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { COMMON_DECKS } from '#lib/review/decks.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';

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
				if (here && stage === 'setup') startNext();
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
		prompt = next(round, pool, alphabet.progress, Math.random);
		offered = byChoice(prompt, options) ? choices(prompt, options.direction, pool, Math.random) : [];
		result = null;
		held = false;
		shown += 1;
		if (prompt.kind === 'word') void fetchCard(prompt.item);
	}

	function start() {
		pool = poolFor(options, words ?? []);
		round = newRound();
		stage = 'drill';
		ask();
	}

	/** The group a learner going step by step has not met yet, or null once every letter has been met. */
	let ahead = $derived.by(() => {
		const group = nextGroups(alphabet.progress).at(-1);
		return group && !options.groups.includes(group) ? group : null;
	});

	/** A round on the letters that come next, with the earlier ones not known yet. */
	function startNext() {
		const groups = nextGroups(alphabet.progress);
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
	function play(url: string, ended?: () => void) {
		if (options.muted) return ended?.();
		const unduck = radio.duck();
		const done = () => {
			unduck();
			ended?.();
		};
		const audio = new Audio(url);
		audio.volume = options.volume;
		audio.addEventListener('ended', done);
		audio.addEventListener('error', done);
		audio.play().catch(done);
	}

	function answer(given: string) {
		if (!prompt || result) return;
		const correct = isRight(prompt, options, given);
		const after = grade(round, alphabet.progress, prompt, correct);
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
			// The day counts as practised (/learn's weekly goal); a round stopped part way does not
			review.finishLetterRound(Date.now());
			canNow = wordsToRead(alphabet.progress, pool.letters, Math.random);
			stage = 'summary';
			sendFinished('alphabet');
			// The round's letters go to the account
			void review.sync();
			prompt = null;
			result = null;
		} else ask();
	}

	onMount(() => () => clearTimeout(timer));

	function toggleGroup(group: GroupId, on: boolean) {
		alphabet.change({ groups: on ? [...options.groups, group] : options.groups.filter((id) => id !== group) });
	}

	function forget() {
		if (confirm(m.alphabet.forgetConfirm)) alphabet.forget();
	}

	// The 33 letters, as /learn counts them: the apostrophe is drilled but is no letter
	const ALL = ALPHABET_LETTERS.map((letter) => letter.letter);
	// A segment's value is one of the choices' own; alphabet.change reads it as it reads storage.
	const set = (name: 'answer' | 'direction' | 'content') => (value: string) =>
		alphabet.change({ [name]: value } as Partial<Options>);

	// The choices are folded away until asked for; closed, their line says how they are set.
	let optionsOpen = $state(false);
	let setAs = $derived(
		[
			m.alphabet.answer[options.answer],
			options.direction === 'read' ? m.alphabet.content[options.content] : m.alphabet.direction.write,
			m.alphabet.soundIs[options.sound && !options.muted ? 'on' : 'off']
		].join(' · '));
</script>

<PageMeta title="{m.pageTitle.alphabet} · {m.meta.site}" description={m.meta.alphabet} />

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
	<header>
		<h1 class="ui-title">{m.pageTitle.alphabet}</h1>
		{#if stage === 'drill'}
			<span class="ui-badge">{m.alphabet.count(result ? round.asked : round.asked + 1, ROUND)}</span>
			<span class="session">
				{@render volume()}
				<button type="button" class="ui-btn" onclick={stop}>{m.alphabet.stop}</button>
			</span>
		{/if}
	</header>

	{#if stage === 'setup'}
		<p class="lead">
			{m.alphabet.lead}
			<span class="onward">{m.alphabet.onward} <a href="/common-words">{m.alphabet.onwardGo}</a>.</span>
		</p>

		<!-- Start first, under the lead: until 2026-12-18 it stood at the bottom
		     of the card below, after three choices and the volume, and a learner
		     on a first day had to read "Cyrillic" and "Latin" before anything
		     could be tried. The choices as they are set suit a first round. -->
		<div class="begin">
			<button type="button" class="ui-btn ui-btn-primary start" disabled={!alphabet.ready} onclick={start}>
				{m.alphabet.start}
			</button>
			<span class="muted count">
				{m.alphabet.chosen(countLetters(letters))}{#if alphabet.ready && knownAmong(alphabet.progress, ALL)}{' · '}{m.alphabet.known(knownAmong(alphabet.progress, ALL), ALL.length)}{/if}
			</span>
		</div>
		<!-- Said only when words were asked for and cannot be given: otherwise a round of letters would come unexplained.
		     Beside Start, not in the fold, where it would go unread. -->
		{#if options.direction === 'read' && options.content !== 'letters' && canRead !== null && canRead < MIN_WORDS}
			<p class="muted" role="status">{m.alphabet.wordsTooFew(canRead)}</p>
		{/if}

		<!-- How a round is asked folds away under a line that says how it is
		     set, as the goal does on /review: the letters are on the first screen -->
		<section class="ui-card setup" class:open={optionsOpen} aria-busy={!alphabet.ready}>
			<button
				type="button"
				class="fold"
				aria-expanded={optionsOpen}
				aria-controls="alphabet-options"
				onclick={() => (optionsOpen = !optionsOpen)}
			>
				<span>
					<b>{m.alphabet.options}</b>
					<span class="muted">{setAs}</span>
				</span>
				<Icon name="chevron-down" size={18} />
			</button>
			<div class="body" id="alphabet-options">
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
			</div>
		</section>

		<LetterChart
			label={m.alphabet.letters}
			progress={alphabet.progress}
			chosen={options.groups}
			ontoggle={toggleGroup}
			onplay={play}
		/>

		<p class="muted kept">
			{m.alphabet.recordings}
			<a href={RECORDINGS_CREDIT.category}>{RECORDINGS_CREDIT.author}</a>,
			<a href={RECORDINGS_CREDIT.licenceUrl}>{RECORDINGS_CREDIT.licence}</a>, {m.alphabet.commons}.
			{m.alphabet.recordingsCut}
			{m.alphabet.kept}
			{#if Object.keys(alphabet.progress).length}
				<button type="button" class="link" onclick={forget}>{m.alphabet.forget}</button>
			{/if}
		</p>
	{:else if stage === 'drill' && prompt}
		<dl class="score">
			<div><dt>{m.alphabet.right}</dt><dd>{round.right}</dd></div>
			<div><dt>{m.alphabet.wrong}</dt><dd>{round.wrong}</dd></div>
			<div><dt>{m.alphabet.streak}</dt><dd>{round.streak}</dd></div>
		</dl>

		{#key shown}
			<AlphabetDrill
				{prompt}
				direction={options.direction}
				choice={byChoice(prompt, options)}
				{offered}
				{result}
				card={prompt.kind === 'word' ? cards.get(prompt.item) : undefined}
				sound={soundOf(prompt)}
				check={(typed) => prompt !== null && isRight(prompt, options, typed)}
				onanswer={answer}
				onnext={goOn}
				onplay={(url) => {
					held = true;
					clearTimeout(timer);
					play(url);
				}}
			/>
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="alphabet-score" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="alphabet-score">{m.alphabet.score(round.right, round.asked)} {m.alphabet.best(round.best)}</p>
			{#if canNow.length}
				<h3 class="ui-label">{m.alphabet.canRead}</h3>
				<ul class="read">
					{#each canNow as { word, meaning } (word)}
						<li><a href={wordPath(word)} lang="uk">{word}</a><span lang="en">{meaning}</span></li>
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
		</section>
	{/if}
</div>

<style>
	.page {
		display: grid;
		/* One column, never wider than the screen: something too wide inside it
		   wraps or shrinks instead of pushing the card past the edge */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: 1.75rem;
	}

	/* The letters need the room of a dictionary page: eight to a row beside their group's name */
	.page.wide {
		gap: 0.75rem;
		max-width: var(--frame-width);
	}

	/* What is switched on and what starts a round are in the flag's yellow,
	   the logo's (--flag in app.css), not the blue of a link. The buttons and
	   the switch are drawn by global classes, here and in the drill. */
	.page :global(.ui-btn.ui-btn-primary) {
		border-color: var(--flag-line);
		background: var(--flag);
		color: var(--flag-ink);
	}

	@media (hover: hover) {
		.page :global(.ui-btn.ui-btn-primary:hover:not(:disabled)) {
			border-color: var(--flag-line);
			background: color-mix(in srgb, var(--flag) 86%, var(--flag-ink));
		}
	}

	.page :global(.ui-switch[data-state='checked']) {
		border-color: var(--flag-line);
		background: var(--flag);
	}

	.page :global(.ui-switch-thumb[data-state='checked']) {
		background: var(--flag-ink);
	}

	/* The choice made in each of the three, as Start is */
	.setup :global(.ui-segment[data-state='checked']) {
		background: var(--flag);
		color: var(--flag-ink);
	}

	/* On a phone the title, the count and Stop do not fit on one line: Stop goes to the right of a second */
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.6rem;
	}

	/* With the text made large, Stop goes under the volume rather than off the edge */
	.session {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-left: auto;
	}

	p,
	h2,
	h3,
	dl,
	dd,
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
	   it what a round will ask; on a phone it takes the line and the count goes under it */
	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
	}

	.start {
		flex: 0 1 14rem;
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

	/* The choices: folded under a line that says how they are set, drawn as /review's fold is */
	.setup .body {
		display: none;
	}

	.setup.open .body {
		display: grid;
		gap: 0.75rem;
	}

	.fold {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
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

	.fold :global(svg) {
		flex: none;
		color: var(--muted);
		transition: transform var(--duration);
	}

	.setup.open .fold :global(svg) {
		transform: rotate(180deg);
	}

	.end {
		gap: 1rem;
		padding: 1.25rem;
		justify-items: center;
		text-align: center;
	}

	/* Wraps only when the text is made large */
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: 0 2rem;
	}

	dt {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	dd {
		font-family: var(--font-heading);
		font-size: var(--title);
		font-variant-numeric: tabular-nums;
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
		accent-color: var(--flag);
	}

	@media (pointer: coarse) {
		.volume input {
			height: 2.75rem;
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

	/* The round so far, over the card */
	.score {
		justify-content: center;
		text-align: center;
	}

	.score dd {
		font-size: var(--text-lg);
		font-weight: 700;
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

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
