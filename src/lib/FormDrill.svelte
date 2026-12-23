<!-- Typing the forms of a word's table, one at a time ("Type them" above the
     table, FormTables.svelte, which fetches this file only when it is chosen).

       3 of 10
       кни́га
       Genitive, plural   кого? чого?
       [ книгів       ]
       [Check]  [Show me]  [⌨]

       ✕ Not quite            книг
       You wrote книгів

     A round is at most ten forms of the one table on show: for a verb, the
     tense whose tab is chosen. A mix of the tenses was the other way, but the
     endings of one tense are one set, which is what the learner has just
     read, and the tab already says which is asked.

     The marking is form-drill.ts. A slip of the pen gets one more try. Another
     form of the word does not, but is named, with its stress. What was missed
     comes back once at the end, and the score counts the first answers. This is
     practice at making forms and nothing more, so nothing is kept and no card
     moves; a finished round counts as a day practised. The end leads to
     the sentences of /practice, where the forms are chosen in use. -->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import Term from '#lib/Term.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { asksOf, formsIn, LESSON_OF, mark, pickRound, type Ask, type Marked } from '#lib/form-drill.ts';
	import { coverable, groupMatched, type FormTable } from '#lib/forms.ts';
	import { termOfLabel } from '#lib/grammar.ts';
	import { formLabel, messagesFor, tagLabel } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { bringIntoView } from '#lib/round-layout.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { useSettings } from '#lib/settings.ts';
	import { changeAtCaret, erased, typedOver } from '#lib/type-at-caret.ts';

	let { table, tables, headword, toTable }: {
		/** The table asked. */
		table: FormTable;
		/** All of the word's, so that a form of another tense is known for one. */
		tables: FormTable[];
		headword: string;
		toTable: () => void;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));
	const uid = $props.id();

	let asks = $derived(asksOf(table, coverable(tables, headword).given));
	let forms = $derived(formsIn(tables, headword));

	const deal = () => pickRound(asks, Math.random);
	let round = $state.raw<Ask[]>(deal());
	let missed = $state.raw<Ask[]>([]);
	/** The ones missed are being asked once more. */
	let repeat = $state(false);
	let at = $state(0);
	let done = $state(false);
	let list = $derived(repeat ? missed : round);
	let ask = $derived(list[at]);

	let typed = $state('');
	/** The last try, where it gets another: `close` or `two`. */
	let nearly = $state.raw<{ as: 'close' | 'two'; given: string } | null>(null);
	let result = $state.raw<(Marked & { given: string }) | null>(null);
	let right = $derived(result?.as === 'right');
	/** What was typed instead, named: кни́гу, accusative singular. */
	let other = $derived(
		result?.found.length
			? groupMatched(result.found, 4, settings.lang === 'en' ? undefined : (tag) => tagLabel(m, settings.lang, tag)).groups
			: []
	);

	function finish(given: string, marked: Marked) {
		result = { ...marked, given: given.trim() };
		show();
		if (marked.as !== 'right' && !repeat) missed = [...missed, ask];
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (result || !typed.trim()) return;
		// Enter pressed twice, or held down, is not a second try
		if (nearly && plain(nearly.given) === plain(typed)) return;
		const marked = mark(ask, forms, headword, typed);
		// бу́ду чита́ти is no miss however often it comes; a slip is let pass once
		if (marked.as === 'two' || (marked.as === 'close' && nearly?.as !== 'close')) {
			nearly = { as: marked.as, given: typed };
			field?.select();
			show();
			return;
		}
		finish(typed, marked);
	}

	let drill: HTMLElement | undefined = $state();

	/**
	 * The switch stands at the foot of a phone's screen as often as not, and the
	 * field and its keyboard then open below it: moves the page as far as it
	 * must, and not at all where the round is in view.
	 */
	const show = () => void tick().then(() => bringIntoView(drill));

	function clear() {
		typed = '';
		nearly = null;
		result = null;
	}

	function next() {
		opened = false;
		clear();
		if (at + 1 < list.length) at += 1;
		else if (!repeat && missed.length) [repeat, at] = [true, 0];
		else {
			done = true;
			// Not in the style guide, which has no cards to count beside
			review?.finishRound(Date.now());
		}
	}

	function again() {
		clear();
		round = deal();
		missed = [];
		[repeat, at, done] = [false, 0, false];
	}

	// --- Focus ---

	let field: HTMLInputElement | undefined = $state();

	/**
	 * Just opened. The arrow keys choose on the switch and among the tenses as
	 * they pass over them, so a field that took the focus there would trap
	 * whoever is only passing. Opened by a press, it takes it.
	 */
	let opened = true;

	/** A touch screen: focusing the field there opens the phone's own keyboard. */
	const touch = matchMedia('(hover: none)').matches;

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	function toField(node: HTMLElement) {
		if (opened && document.activeElement?.matches(':focus-visible')) return;
		// Not a bind:this: the group around it is not bound yet when the field is made.
		// Untracked: shutting the keyboard ran this again and took the focus off the field
		focus((touch && !untrack(() => keyboardOpen) && node.closest<HTMLElement>('.drill')) || node);
		show();
	}

	// --- The on-screen keyboard: open or shut as it was left in /practice ---

	const KEYBOARD_KEY = 'nebokrai-practice-keyboard';
	let keyboardOpen = $state(readOpen());

	function readOpen() {
		try {
			return localStorage.getItem(KEYBOARD_KEY) !== '0';
		} catch {
			return true;
		}
	}

	function toggleKeyboard() {
		keyboardOpen = !keyboardOpen;
		try {
			localStorage.setItem(KEYBOARD_KEY, keyboardOpen ? '1' : '0');
		} catch {
			// Storage blocked: the choice lasts until the round is closed
		}
		field?.focus({ preventScroll: true });
		show();
	}

	// Its keys, and a real keyboard's through it, type where the caret stands
	const insert = (text: string) =>
		changeAtCaret(field, typed, (now, start, end) => typedOver(now, start, end, text), (now) => (typed = now));
	const backspace = () => changeAtCaret(field, typed, erased, (now) => (typed = now));

	/** Enter held down on Next would go through questions that nobody has read. */
	function once(event: KeyboardEvent) {
		if (event.repeat && event.key === 'Enter') event.preventDefault();
	}

	/** "Genitive, plural": the second name follows a comma, so it starts small. */
	const nameOf = (label: string, i: number) => {
		const name = formLabel(m, label);
		return i ? name.charAt(0).toLocaleLowerCase(settings.lang) + name.slice(1) : name;
	};
</script>

<!-- Genitive, plural  кого? чого? -->
{#snippet name(ask: Ask, pressable: boolean)}
	{#each ask.labels as label, i (label)}{@const term = termOfLabel(label)}{#if i}{', '}{/if}{#if term && pressable}<Term id={term}
				>{nameOf(label, i)}</Term
			>{:else}{nameOf(label, i)}{/if}{/each}
	{#if ask.hint}<span class="hint" lang="uk">{ask.hint.replaceAll('на ', 'на ')}</span>{/if}
{/snippet}

<!-- Every form of the cell, each with the note that tells it from the others, as the table has them -->
{#snippet answer(ask: Ask)}
	{#each ask.items as item, i (i)}{#if i}{', '}{/if}<Stressed text={item.form} />{#if item.note}{' '}<small lang={settings.lang}
				>{tagLabel(m, settings.lang, item.note)}</small
			>{/if}{/each}
{/snippet}

{#if done}
	<section class="drill">
		<!-- The button that had the focus is gone: the heading takes it, and the score is read with it -->
		<h3 class="done" tabindex="-1" aria-describedby="{uid}-score" {@attach focus}>{m.practice.done}</h3>
		<p id="{uid}-score">{m.practice.score(round.length - missed.length, round.length)}</p>
		{#if missed.length}
			<h4 class="ui-label">{m.practice.missed}</h4>
			<ul>
				{#each missed as ask (ask.key)}
					<li>
						<b class="form" lang="uk">{#if ask.lead}<span class="lead">{ask.lead}</span>{' '}{/if}{@render answer(ask)}</b>
						<span class="which">{@render name(ask, false)}</span>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="buttons">
			<button type="button" class="ui-btn ui-btn-primary" onclick={again}>{m.practice.again}</button>
			<button type="button" class="ui-btn" onclick={toTable}>{m.word.typeToTable}</button>
		</div>
		<p class="onward">
			<a href={linkTo(LESSON_OF[table.title] ? `/practice?lesson=${LESSON_OF[table.title]}` : '/practice')}>{m.grammar.practise}</a>
		</p>
	</section>
{:else}
	<div class="drill" role="group" tabindex="-1" aria-labelledby="{uid}-word {uid}-ask" aria-describedby="{uid}-count" bind:this={drill}>
		<p class="count" id="{uid}-count">
			{repeat ? m.practice.onceMore(at + 1, list.length) : m.practice.count(at + 1, list.length)}
		</p>
		<div class="ask">
			<span id="{uid}-word"><Headword text={headword} size="sm" /></span>
			<p class="which" id="{uid}-ask">{@render name(ask, true)}</p>
		</div>

		<form onsubmit={submit}>
			<!-- One place for the field and then the right form, so nothing moves -->
			<div class="write">
				{#if ask.lead}<span class="lead" lang="uk" id="{uid}-lead">{ask.lead}</span>{/if}
				{#if result}
					<p class="form filled" class:missed={!right} lang="uk" id="{uid}-answer">{@render answer(ask)}</p>
				{:else}
					<input
						bind:this={field}
						bind:value={typed}
						class="ui-field"
						type="text"
						lang="uk"
						aria-label={m.practice.yourAnswer}
						aria-describedby="{uid}-count {uid}-word {uid}-ask{ask.lead ? ` ${uid}-lead` : ''}"
						autocomplete="off"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						maxlength="60"
						enterkeyhint="done"
						inputmode={keyboardOpen ? 'none' : undefined}
						{@attach toField}
					/>
				{/if}
			</div>
			<!-- Said while the focus stays in the field -->
			<p class="nearly" role="status">
				{#if nearly && !result}{nearly.as === 'two' ? m.word.typeTwoWords : m.practice.close}{/if}
			</p>
			<div class="actions">
				{#if result}
					<!-- The verdict is no live region: Next takes the focus and is described by it -->
					<button
						type="button"
						class="ui-btn ui-btn-primary main"
						aria-describedby="{uid}-verdict {uid}-answer{other.length ? ` ${uid}-other` : ''}"
						onclick={next}
						onkeydown={once}
						{@attach focus}
					>
						{m.practice.next} <kbd class="ui-kbd">Enter</kbd>
					</button>
				{:else}
					<button type="submit" class="ui-btn ui-btn-primary main" disabled={!typed.trim()}>{m.practice.check}</button>
					<button type="button" class="ui-btn" onclick={() => finish('', { as: 'wrong', found: [] })}>{m.word.typeShow}</button>
					<button
						type="button"
						class="ui-btn keys"
						aria-label={m.practice.keyboard}
						title={m.keyboard.toggle}
						aria-expanded={keyboardOpen}
						aria-controls="{uid}-keyboard"
						onclick={toggleKeyboard}><Icon name="keyboard" size={20} /></button
					>
				{/if}
			</div>
		</form>

		<!-- The keyboard, and once answered the verdict in its room -->
		<div class="board">
			{#if keyboardOpen}
				<div class="keyboard" class:spent={result} inert={result !== null}>
					<UkrainianKeyboard id="{uid}-keyboard" input={field} oninsert={insert} onbackspace={backspace} onstress={() => {}} />
				</div>
			{/if}
			{#if result}
				<div class="told">
					<p class="verdict" class:missed={!right} id="{uid}-verdict">
						<Icon name={right ? 'check' : 'x'} size={18} />
						{right ? m.practice.correct : m.practice.incorrect}
					</p>
					{#if !right && result.given}
						<p class="other" id="{uid}-other">
							{m.spelling.you}
							{#each other as group, i (group.form)}{#if i}{' · '}{/if}<b lang="uk"><Stressed text={group.form} /></b>: {group.labels.join('; ')}{:else}<s
									lang="uk">{result.given}</s
								>{/each}
						</p>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	p,
	h3,
	h4,
	ul {
		margin: 0;
	}

	.drill {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.75rem;
		padding-top: 0.25rem;
		text-align: center;
	}

	/* Focused by the page, never by Tab: no ring round the whole round, or a title */
	.drill:focus,
	.done:focus {
		outline: none;
	}

	.count {
		color: var(--muted);
		font-size: var(--text-sm);
		font-variant-numeric: tabular-nums;
	}

	.ask {
		display: grid;
		justify-items: center;
		gap: 0.25rem;
	}

	.which {
		color: var(--ink-2);
		overflow-wrap: anywhere;
	}

	.hint {
		display: inline-block;
		margin-left: 0.35rem;
		color: var(--muted);
	}

	form {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		width: min(100%, 24rem);
	}

	.write {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		width: 100%;
		min-height: 3rem;
	}

	.write input {
		flex: 1;
		min-width: 0;
		min-height: 3rem;
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.lead {
		flex: none;
		color: var(--muted);
		font-family: var(--font-headword);
		font-weight: 400;
	}

	.form {
		font-family: var(--font-headword);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.form small {
		color: var(--muted);
		font-family: var(--font-text);
		font-weight: 400;
	}

	.filled {
		padding: 0.2rem 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--right-soft);
		font-size: var(--text-lg);
	}

	/* The line under the form a miss had to be given, as in the grammar practice */
	.filled.missed {
		background: none;
		box-shadow: inset 0 -2px 0 var(--stress);
	}

	.nearly {
		color: var(--ink);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* No room of its own while it is empty, but still there: a live region has to be on the page before it speaks */
	.nearly:empty {
		margin-top: -0.6rem;
	}

	.actions,
	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
	}

	.main {
		flex: 1;
		justify-content: center;
	}

	.actions .ui-btn,
	.buttons .ui-btn {
		min-height: 2.75rem;
	}

	/* The keyboard and the verdict in one cell, as tall as the keyboard */
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		width: 100%;
		min-height: 3.5rem;
	}

	.board > * {
		grid-area: 1 / 1;
	}

	.spent {
		visibility: hidden;
	}

	.told {
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 0.35rem;
	}

	.verdict {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--right);
		font-weight: 700;
	}

	.verdict.missed {
		color: var(--stress);
	}

	.other {
		color: var(--ink-2);
		font-size: var(--text-sm);
		overflow-wrap: anywhere;
	}

	.other b,
	.other s {
		color: var(--ink);
		font-family: var(--font-headword);
	}

	.done {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	ul {
		display: grid;
		gap: 0.4rem;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
	}

	li .which,
	.onward {
		font-size: var(--text-sm);
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
