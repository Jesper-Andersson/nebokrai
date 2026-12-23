<!-- /read/your-text: a text the learner brings, read as a story is:

       ← Stories
       Read your own text
       [ a box to paste it into ]
       [Read]   Your text stays in this browser. …

     and once it is read:

       312 words · you know 64% · 7 different words are not in the dictionary
       Underlined words are ones you have not learnt yet. …
       the text, every word a button (Sentence.svelte)
       Words to learn from this text: ten at a time, with [Save these 10 words]

     The text never leaves the browser (src/lib/own-text.ts); the privacy page
     says so, and has to stay true. The box has no name, so that a press of
     Read before the page is live does not put the text in the address. The
     words saved go into one list with a fixed name: a list named after the
     text, as a story's is, would put its first line in the account. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onDestroy, tick } from 'svelte';
	import { snapshot } from '$app/navigation';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { meaningKey } from '#lib/meaning.ts';
	import SaveButton from '#lib/SaveButton.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import { percent } from '#lib/coverage.ts';
	import { SEND_WAIT_MS } from '#lib/ask.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import {
		TEXT_MAX, cleanText, fitText, missingWords, paragraphsOf, requestsFor, settleNames, settleShort, shareKnown, shareLearning,
		unknownWords, wordsIn, wordsToLearn, type Lookup
	} from '#lib/own-text.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordSummary } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	/** The underlines begin once the reader has this many word cards, as in a story. */
	const MARK_FROM = 20;
	/** Words to learn shown at first, and added by each "Show more". */
	const LEARN_STEP = 10;

	let input = $state('');
	/** The text being read; null while the box is shown. */
	let text = $state<string | null>(null);
	let cut = $state(false);
	let lookup = $state.raw<Lookup>({});
	let looking = $state(false);
	let error = $state<string | null>(null);
	/** Worked out when the text is read, so that a word saved from the list stays where it was. */
	let learn = $state.raw<string[]>([]);
	let shown = $state(LEARN_STEP);
	let summaries = $state.raw(new Map<string, WordSummary>());
	let adding = $state(false);

	let box = $state<HTMLTextAreaElement>();
	let facts = $state<HTMLElement>();
	let heading = $state<HTMLElement>();

	// A lookup that ends after the reader has gone to another page must not move that page
	let gone = false;
	onDestroy(() => (gone = true));

	const now = Date.now();
	let paragraphs = $derived(text === null ? [] : paragraphsOf(text));
	let wordCards = $derived(text === null ? 0 : [...review.cards.keys()].filter((key) => !key.startsWith('grammar:')).length);
	let marking = $derived(wordCards >= MARK_FROM);
	let share = $derived(text !== null && wordCards ? shareKnown(text, lookup, review.cards, now) : null);
	let learning = $derived(text !== null && wordCards ? percent(shareLearning(text, lookup, review.cards, now)) : 0);
	let missing = $derived(missingWords(lookup));
	let toLearn = $derived(learn.slice(0, shown));
	/** Whether the dictionary has any word of the text that is not a name. */
	let countable = $derived(text !== null && shareKnown(text, lookup, new Map(), now) !== null);
	let unsaved = $derived(toLearn.filter((word) => !saved.has(word)));

	async function post<T>(url: string, body: unknown): Promise<T> {
		const res = await fetch(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(SEND_WAIT_MS)
		});
		if (!res.ok) throw new Error(String(res.status));
		return res.json();
	}

	/** Show the text with what is known of its words. */
	function open(fitted: string, wasCut: boolean, found: Lookup, count = LEARN_STEP) {
		lookup = found;
		cut = wasCut;
		learn = wordsToLearn(fitted, found, review.cards, (word) => saved.has(word));
		shown = count;
		text = fitted;
		void summarise();
	}

	async function read(event: SubmitEvent) {
		event.preventDefault();
		if (looking) return;
		error = null;
		const fitted = fitText(cleanText(input));
		if (!wordsIn(fitted.text).length) {
			error = m.ownText.empty;
			box?.focus();
			return;
		}
		looking = true;
		try {
			// The account may know of cards made on another device
			await review.load();
			if (gone) return;
			const found: Lookup = {};
			// One after another: a long text must not take the dictionary all at once
			for (const words of requestsFor(fitted.text)) {
				Object.assign(found, (await post<{ words: Lookup }>('/api/words/lemmas', { words })).words);
				if (gone) return;
			}
			open(fitted.text, fitted.cut, settleNames(fitted.text, settleShort(fitted.text, found)));
			await tick();
			// The button that was pressed is gone: a screen reader goes on from the result
			facts?.focus({ preventScroll: true });
			window.scrollTo({ top: 0 });
		} catch {
			error = m.ownText.failed;
		} finally {
			looking = false;
		}
	}

	/** The headword and first meaning of the words shown. Without them the plain spelling stands. */
	async function summarise() {
		const ask = toLearn.filter((word) => !summaries.has(word));
		if (!ask.length) return;
		try {
			const answer = await post<{ words: WordSummary[] }>('/api/words/summary', { words: ask });
			summaries = new Map([...summaries, ...answer.words.map((s) => [s.word, s] as const)]);
		} catch {
			// The words can still be opened and saved
		}
	}

	/** A button that is pressed and then gone takes the focus with it: the list's heading gets it. */
	async function keepFocus() {
		await tick();
		if (document.activeElement === document.body) heading?.focus({ preventScroll: true });
	}

	function more() {
		shown += LEARN_STEP;
		void summarise();
		void keepFocus();
	}

	async function saveShown() {
		if (adding) return;
		adding = true;
		const added = await saved.importWords(unsaved, m.ownText.list);
		adding = false;
		void keepFocus();
		if (added === null && saved.expired) toaster.addToast({ closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } });
		else toaster.addToast({ data: { title: added === null ? m.read.addFailed : m.read.added(added, m.ownText.list) } });
	}

	async function back(empty: boolean) {
		if (empty) input = '';
		text = null;
		error = null;
		await tick();
		box?.focus();
	}

	/** The most of the box that is kept for coming back, far over what is read: the reader may still want the rest. */
	const KEEP_MAX = 200_000;

	// A word's card leads to the word's page. Without this, coming back from it
	// found an empty box and the text was gone. The browser keeps it for this
	// tab alone and drops it when the tab closes. The place on the page is kept
	// too: SvelteKit restores it while the page is still the short box.
	snapshot<{ input: string; text: string | null; cut: boolean; lookup: Lookup; shown: number; y: number }>({
		id: 'own-text',
		capture: () => ({
			input: input.slice(0, KEEP_MAX), text, cut, lookup: text === null ? {} : lookup, shown, y: window.scrollY
		}),
		restore: async (was) => {
			input = was.input;
			if (was.text === null) return;
			open(was.text, was.cut, was.lookup, was.shown);
			await tick();
			// After a reload the text is first set in a stand-in font, on fewer lines
			document.body.getBoundingClientRect();
			await document.fonts.ready;
			requestAnimationFrame(() => !gone && window.scrollTo({ top: was.y, behavior: 'instant' }));
		}
	});
</script>

<PageMeta title="{m.meta.title.ownText} · {m.meta.site}" description={m.meta.ownText} />

<div class="ui-page page">
	<p class="back"><a href={linkTo('/read')}><Icon name="arrow-left" size={14} /> {m.read.back}</a></p>
	<h1 class="ui-title">{m.ownText.title}</h1>

	{#if text === null}
		<p class="lead">{m.ownText.lead}</p>
		<form onsubmit={read}>
			<label for="own-text">{m.ownText.label}</label>
			<textarea
				id="own-text"
				class="ui-field"
				rows="10"
				spellcheck="false"
				autocomplete="off"
				aria-describedby="own-text-limit{error ? ' own-text-error' : ''}"
				aria-invalid={error === m.ownText.empty ? 'true' : undefined}
				bind:this={box}
				bind:value={input}
			></textarea>
			<p class="note" id="own-text-limit">{m.ownText.limit}</p>
			{#if error}<p class="error" id="own-text-error" role="alert">{error}</p>{/if}
			<button type="submit" class="ui-btn ui-btn-primary" aria-disabled={looking}>
				{looking ? m.ownText.going : m.ownText.go}
			</button>
			<p class="note">{m.ownText.private} <a href={linkTo('/privacy')}>{m.ownText.privacy}</a></p>
		</form>
	{:else}
		<p class="facts" tabindex="-1" bind:this={facts}>
			{[
				m.read.words(paragraphs.reduce((n, p) => n + wordsIn(p).length, 0)),
				share !== null ? m.read.known(percent(share)) : null,
				learning ? m.read.learning(learning) : null,
				missing ? m.ownText.missing(missing) : null
			]
				.filter(Boolean)
				.join(' · ')}
		</p>
		<p class="note">{marking ? m.read.key : m.read.keyNew} {wordCards ? m.ownText.counted : m.ownText.noCards}</p>
		{#if cut}<p class="cut">{m.ownText.cut}</p>{/if}
		<p class="row">
			<button type="button" class="ui-btn" onclick={() => back(false)}>{m.ownText.change}</button>
			<button type="button" class="ui-btn" onclick={() => back(true)}>{m.ownText.another}</button>
		</p>

		<div class="text">
			{#each paragraphs as paragraph, i (i)}
				<p lang="uk"><Sentence text={paragraph} unknown={marking ? unknownWords(paragraph, lookup, review.cards) : undefined} quiet /></p>
			{/each}
		</div>

		{#if countable}<section class="learn">
			<h2 tabindex="-1" bind:this={heading}>{m.ownText.learn}</h2>
			{#if learn.length}
				<p class="note">{m.ownText.learnNote}</p>
				<ul>
					{#each toLearn as word (word)}
						{@const summary = summaries.get(word)}
						<li>
							<span class="word">
								<Headword text={summary?.headword ?? word} size="sm" href={wordPath(word)} />
								{#if summary?.glosses[0]}<span class="gloss" lang="en">{summary.glosses[0]}</span>{/if}
							</span>
							<SaveButton {word} headword={summary?.headword ?? word} meaning={summary && meaningKey(summary, summary.glosses[0])} />
						</li>
					{/each}
				</ul>
				<p class="row">
					{#if unsaved.length}
						<button type="button" class="ui-btn ui-btn-primary" onclick={saveShown} aria-disabled={adding}>
							{m.ownText.save(unsaved.length)}
						</button>
					{/if}
					{#if learn.length > shown}
						<button type="button" class="ui-btn" onclick={more}>{m.ownText.more}</button>
					{/if}
				</p>
			{:else}
				<p class="note">{m.ownText.allSaved}</p>
			{/if}
		</section>{/if}
	{/if}
</div>

<FeatureList end="prose" />

<style>
	.page {
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	.back {
		margin: 0 0 var(--gap-stack);
		font-size: var(--text-sm);
	}

	.back a {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
	}

	.lead {
		margin: 0 0 var(--gap-block);
		font-size: var(--text-lg);
		color: var(--on-page);
	}

	form {
		display: grid;
		gap: var(--gap-inline);
		justify-items: start;
	}

	label {
		font-weight: 600;
	}

	textarea {
		font-family: var(--font-reading);
		font-size: var(--text-lg);
		line-height: 1.5;
		resize: vertical;
	}

	.note {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	.error {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--stress);
	}

	.note a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.facts {
		margin: var(--gap-inline) 0 var(--gap-tight);
		font-weight: 600;
	}

	/* Focused by the page itself, to be read out; they are nothing to press */
	.facts:focus,
	.learn h2:focus {
		outline: none;
	}

	.cut {
		margin: var(--gap-inline) 0 0;
		font-size: var(--text-sm);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline);
		margin: var(--gap-stack) 0 0;
	}

	/* A song's lines and a list's stay lines of their own */
	.text p {
		margin: var(--gap-stack) 0 0;
		font-size: var(--text-xl);
		line-height: 1.55;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	.text {
		margin-top: var(--gap-block);
	}

	.learn {
		margin-top: var(--gap-section);
		padding-top: var(--gap-stack);
		border-top: 1px solid var(--border);
	}

	.learn h2 {
		margin: 0 0 var(--gap-tight);
		font-family: var(--font-heading);
		font-size: var(--text-xl);
	}

	ul {
		margin: var(--gap-inline) 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--gap-stack);
		padding: var(--gap-inline) 0;
		border-bottom: 1px solid var(--border);
	}

	.word {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 var(--gap-inline);
		min-width: 0;
	}

	.gloss {
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	@media (max-width: 760px) {
		.text p {
			font-size: var(--text-lg);
		}
	}
</style>
