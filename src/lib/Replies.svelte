<!-- Understanding the replies in one situation (/moving-to-ukraine/taxi,
     moving.ts). First the three questions the learner will ask, each to be
     heard, with the replies folded away for whoever wants to read them first.
     Then the round (RepliesRound.svelte), by ear, in their place.

     It comes back on later days as the dialogues do (returns.ts), and is kept
     with them (moving.ts repliesId). -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import HearList from '#lib/HearList.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import RepliesRound from '#lib/RepliesRound.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import { dialoguePath } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { linkTo } from '#lib/link.ts';
	import { Listening } from '#lib/listening.svelte.ts';
	import {
		MOVING_IDS, MOVING_PATH, REPLIES, newReplies, nextStep, repliesId, repliesReturns, type MovingId, type RouteProgress
	} from '#lib/moving.ts';
	import { answered, type Phrase, type Round } from '#lib/phrases.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { keepPhrases } from '#lib/keep-phrases.ts';
	import { useSettings } from '#lib/settings.ts';
	import { SPOKEN } from '#lib/spoken.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	let { id, spoken = SPOKEN }: {
		id: MovingId;
		/** The computer voice's files; without a connection, those kept here. */
		spoken?: Readonly<Record<string, string>>;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let exchanges = $derived(REPLIES[id]);
	let questions = $derived(exchanges.map(({ question }) => question));
	// Each has a sound file (spoken.ts), and none is an entry with a recording
	// svelte-ignore state_referenced_locally
	const listening = new Listening(
		useRadio(), () => exchanges.flatMap(({ question, replies }) => [question, ...replies]), () => ({}), useTellSilent(), spoken);
	/** Every reply can be heard: always with a connection, and without one when the sound was kept or the device has a voice. */
	let heard = $derived(exchanges.every(({ replies }) => replies.every((reply) => listening.heard.includes(reply))));

	let progress = $derived<RouteProgress>(review.progress.dialogues?.sets ?? {});
	let today = $state(0);
	let left = $derived(repliesReturns.daysLeft(progress, repliesId(id), today));
	let following = $derived(nextStep(progress, today));
	let followingName = $derived(following && (following.kind === 'dialogue'
		? m.dialogues.name[following.id] : m.moving.repliesOf(m.dialogues.name[following.id])));

	onMount(() => {
		today = dayNumber(Date.now());
		void review.load();
		if (!review.offline) void keepPhrases(exchanges.flatMap(({ question, replies }) => [question, ...replies].map(({ text }) => text)));
		return listening.start();
	});

	let round = $state.raw<Round | null>(null);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	/** Played as its question comes: the learner has just pressed a button, so the browser allows it. */
	function playAsked() {
		const asked = round?.queue[0];
		// Without its file, a device that has no Ukrainian voice would read it in another language's
		if (asked && listening.heard.includes(asked)) listening.hear(asked);
	}

	async function practise() {
		listening.hush();
		round = newReplies(id, Math.random);
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
		playAsked();
	}

	function answer(right: boolean) {
		if (!round) return;
		listening.hush();
		round = answered(round, right);
		if (round.queue.length) return playAsked();
		// The page may have been open since yesterday
		today = dayNumber(Date.now());
		const after = repliesReturns.practised(progress, repliesId(id), today);
		if (after !== progress) review.changeProgress('dialogues', withSets(review.progress.dialogues, after, Date.now()), false);
		// Also when practised before its day, which leaves it as it was
		review.finishRound(Date.now());
	}

	function backToStart() {
		listening.hush();
		returned = true;
		round = null;
	}

	const takeBack = (button: HTMLElement) => {
		if (returned) button.focus();
		returned = false;
	};
</script>

<PageMeta title="{m.moving.repliesOf(m.dialogues.name[id])} · {m.meta.title.moving} · {m.meta.site}" description="{m.dialogues.scene[id]} {m.moving.repliesLead}" />

{#snippet listen(phrase: Phrase, label: string)}
	<HearButton {listening} {phrase} {label} />
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="note">{m.moving.place(MOVING_IDS.indexOf(id) + 1, MOVING_IDS.length)}</p>
		<h1 class="ui-title">{m.moving.repliesOf(m.dialogues.name[id])}</h1>
		{#if !round}<p class="lead">{heard ? m.moving.repliesLead : m.moving.readLead}</p>{/if}
	</header>

	{#if !round}
		<section aria-labelledby="replies-ask">
			<h2 class="ui-label" id="replies-ask">{m.moving.willAsk}</h2>
			<HearList items={questions} {listening} href={() => undefined} />
		</section>
		<div class="buttons">
			<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>
				{#if heard}<Icon name="speaker" size={16} /> {m.moving.begin}{:else}{m.moving.beginReading}{/if}
			</button>
			<a class="ui-btn" href={linkTo(dialoguePath(id))}>{m.moving.conversation}</a>
		</div>
		<details>
			<summary>{m.moving.readFirst}</summary>
			{#each exchanges as { question, replies }, i (question.text)}
				<h3 lang="uk">{question.text}</h3>
				<ul>
					{#each replies as reply, n (reply.text)}
						<li>
							{@render listen(reply, `reply-${i}-${n}`)}
							<span>
								<span lang="uk" id="reply-{i}-{n}">{reply.text}</span>
								<span class="mean" lang="en">{reply.meaning}</span>
							</span>
						</li>
					{/each}
				</ul>
			{/each}
		</details>
		<p class="note no-print">
			{heard ? m.dialogues.voice : m.offlinePhrases.silent}
			{#if !review.offline}<a href={linkTo('/report')}>{m.dialogues.report}</a>{/if}
		</p>
		<p class="note no-print"><a href={linkTo(MOVING_PATH)}>{m.moving.all}</a></p>
	{:else if !over}
		<RepliesRound {id} {round} {listen} heard={listening.heard.includes(round.queue[0])} onanswer={answer} onstop={backToStart} />
	{:else}
		<RoundEnd {round} {listening} describedby="replies-return">
			<p id="replies-return">{left === null ? m.phrases.finished : m.moving.returns(left)}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={backToStart}>{m.moving.back}</button>
				<button type="button" class="ui-btn" onclick={practise}>{m.alphabet.again}</button>
				{#if following && followingName}
					<a class="ui-btn ui-btn-primary" href={linkTo(following.href)}>{m.moving.next(followingName)} <Icon name="arrow-right" size={16} /></a>
				{:else}
					<a class="ui-btn ui-btn-primary" href={linkTo(MOVING_PATH)}>{m.moving.all} <Icon name="arrow-right" size={16} /></a>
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
	h3,
	ul {
		margin: 0;
	}

	section > .ui-label {
		margin-bottom: 0.3rem;
	}

	.note {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.note a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.buttons .ui-btn {
		box-sizing: border-box;
		min-height: 2.75rem;
	}

	a.ui-btn {
		text-decoration: none;
	}

	summary {
		min-height: 1.75rem;
		color: var(--ink);
		font-weight: 600;
		cursor: pointer;
	}

	details h3 {
		margin-top: 0.8rem;
		font-size: 1rem;
	}

	details ul {
		padding: 0;
		list-style: none;
	}

	details li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0.6rem;
		padding-block: 0.3rem;
	}

	.mean {
		display: block;
		color: var(--on-page);
		font-size: var(--text-sm);
	}
</style>
