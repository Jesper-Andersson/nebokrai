<!-- The check of a stage of the path (/check/<stage>): what it asks, the
     questions one by one, and the result by part, with what the learner can do
     now and links to what they missed. check/check.ts says what is asked and why.

     The sentences and the words are fetched when it begins. Without them there
     is no check, and the page says so and offers to try again: one of only
     the parts that are written here would count as passed for less. A line
     that cannot be played is left out and not counted. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { onMount, tick } from 'svelte';
	import BuildQuestion from '#lib/BuildQuestion.svelte';
	import CheckQuestion from '#lib/CheckQuestion.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { listGloss } from '#lib/browse.ts';
	import {
		COUNT, PARTS, TOTAL, buildingQuestions, decksOf, grammarQuestions, listeningQuestions, pointsOf,
		readingQuestions, scoreOf, shuffled, wordQuestions, wordsToFetch, type Part, type Question, type Repeat
	} from '#lib/check/check.ts';
	import { CHECK_IDS, checkPath, passed, type CheckId } from '#lib/check/ids.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { introPath, lessonName, lessonOfPoint } from '#lib/practice/intros.ts';
	import type { Gap } from '#lib/practice/round.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { cardMeanings } from '#lib/review/first-meanings.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { withCheck } from '#lib/review/progress.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { bringIntoView, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';
	import { SPOKEN } from '#lib/spoken.ts';

	let { id }: { id: CheckId } = $props();

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));
	let name = $derived(m.path.stage[id]);
	let best = $derived(review.progress.checks?.stages[id]);

	const WAIT_MS = 12_000;
	const player = wordPlayer(() => radio.duck());

	let stage = $state<'setup' | 'round' | 'result'>('setup');
	let loading = $state(false);
	let failed = $state(false);
	let questions = $state.raw<Question[]>([]);
	let at = $state(0);
	let answers = $state.raw<{ part: Part; right: boolean; repeat: Repeat }[]>([]);
	let silent = $state(false);
	/** What arrives after the page was left starts nothing. */
	let started = 0;

	let now = $derived(questions[at]);
	let right = $derived(answers.filter((answer) => answer.right).length);
	let holds = $derived(passed(right, answers.length));
	let following = $derived(CHECK_IDS[CHECK_IDS.indexOf(id) + 1]);

	onMount(() => {
		void review.load();
		return () => {
			started += 1;
			player.stop();
		};
	});

	async function ask<T>(url: string, init: RequestInit = {}): Promise<T> {
		const res = await fetch(url, { ...init, signal: AbortSignal.timeout(WAIT_MS) });
		if (!res.ok) throw new Error(`${url}: ${res.status}`);
		return res.json();
	}

	async function words(): Promise<Question[]> {
		const decks = await Promise.all(decksOf(id).map(async (deck) =>
			[deck, (await ask<{ words: string[] }>(`/api/review/deck/${deck}`)).words] as const));
		const drawn = wordsToFetch(id, new Map(decks), Math.random);
		// With the meanings the flashcards teach: так is asked as "yes", not "so, thus"
		const { words: cards } = await ask<{ words: WordCard[] }>('/api/words/cards', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ words: drawn, meanings: cardMeanings(drawn) })
		});
		return wordQuestions(cards, listGloss, Math.random);
	}

	async function grammar(): Promise<Question[]> {
		const { gaps } = await ask<{ gaps: Gap[] }>(`/api/practice?points=${pointsOf(id, Math.random).join()}`);
		return grammarQuestions(shuffled(gaps, Math.random), Math.random);
	}

	async function start() {
		if (loading) return;
		// In the press on Start: Safari then lets the lines play by themselves
		player.ready();
		loading = true;
		failed = false;
		const mine = ++started;
		try {
			const [gaps, meanings] = await Promise.all([grammar(), words()]);
			if (gaps.length < COUNT.grammar || meanings.length < COUNT.words) throw new Error('too few');
			if (mine !== started) return;
			questions = [...gaps, ...meanings, ...listeningQuestions(id, Math.random), ...readingQuestions(id, Math.random), ...buildingQuestions(id, Math.random)];
			at = 0;
			answers = [];
			silent = false;
			stage = 'round';
			toTop();
		} catch {
			if (mine === started) failed = true;
		} finally {
			if (mine === started) loading = false;
		}
	}

	async function hear() {
		const question = now;
		if (question?.part !== 'listening') return;
		silent = false;
		const played = await player.play(SPOKEN[question.line.text]);
		// Blocked: the browser wants a press, and the button is one
		if (played === 'failed' && question === now) silent = true;
	}

	const answer = (ok: boolean) => (answers = [...answers, { part: now.part, right: ok, repeat: now.repeat }]);

	function goOn() {
		player.stop();
		silent = false;
		at += 1;
		if (at < questions.length) {
			toTop();
			return void hear();
		}
		leave('result');
		sendFinished('check');
		const ms = Date.now();
		review.changeProgress('checks', withCheck(review.progress.checks, id, right, answers.length, ms), false);
		review.finishRound(ms);
	}

	function leave(to: 'setup' | 'result') {
		player.stop();
		stage = to;
	}

	let heading: HTMLElement | undefined = $state();

	/** Back to the start. The button pressed is gone, so the page's title takes the focus. */
	async function stop() {
		leave('setup');
		await tick();
		heading?.focus();
	}

	let bar: HTMLElement | undefined = $state();
	/** Each question from its beginning: the button that goes on can be far down the one before it. */
	const toTop = () => void tick().then(() => bringIntoView(bar));

	/** A place to read on after a miss, and its name; each once, however often it was missed. */
	const linkOf = (repeat: Repeat): { href: string; text: string; word?: boolean } => {
		switch (repeat.kind) {
			case 'rule': {
				const lesson = lessonOfPoint(repeat.point)!;
				return { href: introPath(lesson), text: lessonName(lesson, settings.lang) };
			}
			case 'word': return { href: wordPath(repeat.word), text: repeat.headword, word: true };
			case 'dialogue': return { href: `/dialogues/${repeat.id}`, text: m.check.dialogue(m.dialogues.name[repeat.id]) };
			case 'text': return { href: '/read', text: m.pageTitle.read };
			case 'build': return { href: '/build', text: m.pageTitle.build };
		}
	};
	let toRepeat = $derived([...new Map(answers.filter((each) => !each.right).map(({ repeat }) => linkOf(repeat)).map((link) => [link.href, link])).values()]);

	const focus = (node: HTMLElement) => node.focus();
</script>

<PageMeta title="{m.check.title(name)} · {m.meta.site}" description="{m.check.can[id].join('. ')}." />

<div class="ui-page page">
	{#if stage !== 'round'}<a class="up" href={linkTo('/check')}>{m.pageTitle.check}</a>{/if}
	<h1 class={stage === 'round' ? 'ui-sr-only' : 'ui-title'} tabindex="-1" bind:this={heading}>{m.check.title(name)}</h1>

	{#if stage === 'setup'}
		<p class="lead">{m.check.about(TOTAL)}</p>
		<section class="ui-card box">
			<h2 class="ui-label">{m.check.asks}</h2>
			<ul class="parts">
				{#each PARTS as part (part)}<li>{m.check.part[part]} <span class="muted">{COUNT[part]}</span></li>{/each}
			</ul>
			{#if best}<p>{m.check.best(best.right, best.total)}</p>{/if}
			<button type="button" class="ui-btn ui-btn-primary start" aria-busy={loading} onclick={start}>
				<Icon name="play" size={16} filled />
				{m.check.start}
			</button>
			<p class="failed" role="status">{failed ? m.check.failed : ''}</p>
		</section>
		<p class="lead small">{m.check.free}</p>
	{:else if stage === 'round' && now}
		<div class="ui-round-bar" bind:this={bar} {@attach practising}>
			<span class="ui-badge">{m.alphabet.count(at + 1, questions.length)}</span>
			<span class="part">{m.check.part[now.part]}</span>
			<button type="button" class="ui-btn" onclick={stop} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
		{#key now}
			{#if now.part === 'building'}
				<BuildQuestion sentence={now.sentence} tries={1} onanswer={answer} onnext={goOn} />
			{:else}
				<CheckQuestion question={now} {silent} onhear={hear} onanswer={answer} onnext={goOn} onskip={goOn} />
			{/if}
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card box">
			<h2 class="score" tabindex="-1" aria-describedby="check-verdict" {@attach focus}>{m.check.score(right, answers.length)}</h2>
			<p id="check-verdict">{holds ? m.check.passed(name) : m.check.notYet}</p>
			<dl>
				{#each scoreOf(answers) as part (part.part)}
					<div>
						<dt>{m.check.part[part.part]}</dt>
						<dd class={{ all: part.right === part.total }}>{part.right} / {part.total}</dd>
					</div>
				{/each}
			</dl>
			{#if holds}
				<h3 class="ui-label">{m.check.canNow}</h3>
				<ul class="list">
					{#each m.check.can[id] as line (line)}<li><Mixed text={line} /></li>{/each}
				</ul>
			{/if}
			{#if toRepeat.length}
				<h3 class="ui-label">{m.check.repeat}</h3>
				<ul class="list">
					{#each toRepeat as link (link.href)}
						<li><a href={linkTo(link.href)} lang={link.word ? 'uk' : undefined}><Stressed text={link.text} /></a></li>
					{/each}
				</ul>
			{/if}
			<div class="ways">
				<button type="button" class="ui-btn" aria-busy={loading} onclick={start}>{m.check.again}</button>
				{#if holds && following}
					<a class="ui-btn" href={linkTo(checkPath(following))}>{m.check.next(m.path.stage[following])}</a>
				{/if}
				<a class="ui-btn ui-btn-primary" href={linkTo('/learn')}>{m.check.toLearn}</a>
			</div>
			<p class="failed" role="status">{failed ? m.check.failed : ''}</p>
		</section>
	{/if}
</div>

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
	ul,
	dl,
	dd {
		margin: 0;
	}

	.up {
		justify-self: start;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.lead {
		color: var(--on-page);
	}

	.small {
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.box {
		display: grid;
		gap: 0.9rem;
		padding: 1.25rem;
	}

	.parts {
		display: grid;
		gap: 0.35rem;
		padding: 0;
		list-style: none;
	}

	.parts li,
	dl > div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
	}

	.start {
		justify-content: center;
		padding: 0.7rem 1.5rem;
		font-size: var(--text-lg);
	}

	.failed {
		color: var(--stress);
		font-weight: 600;
	}

	.failed:empty {
		display: none;
	}

	.part {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.score {
		font-family: var(--font-heading);
		font-size: var(--headword-md);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h1:focus,
	.score:focus {
		outline: none;
	}

	dl {
		display: grid;
		gap: 0.35rem;
	}

	dd.all {
		color: var(--right);
		font-weight: 700;
	}

	.list {
		display: grid;
		gap: 0.35rem;
		padding-left: 1.2rem;
	}

	/* 24px high, enough for a thumb */
	.list a {
		display: inline-block;
		min-height: 24px;
		color: var(--accent);
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.ways .ui-btn {
		justify-content: center;
		min-height: 2.75rem;
	}

	@media (max-width: 600px) {
		.ways .ui-btn {
			flex: 1 1 100%;
		}
	}
</style>
