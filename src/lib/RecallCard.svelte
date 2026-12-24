<!-- A flashcard answered by typing (/review), for a word reviewed before: the
     design the user chose on 2026-11-15 ("B · The word first, then its form").
     Two steps on one card. First the meaning, and the Ukrainian word to type:
       water   noun   [вода      ]
     then the card's Tatoeba sentence, asking for the form it needs:
       ✓ вода́   Please give me a glass of water.
       Дайте, будь ласка, склянку [    ].
     A word typed in another form (воду) still counts as the word; a Latin
     answer near it gets one more try. Stuck, the learner can ask for its
     first letter (в _ _ _), then for the word among four to pick from; a word
     typed after the letter still counts as recalled, one picked out does not.
     In the sentence, the right word with another ending gets one more try
     too, with a hint. Then the whole answer shows, and the page offers Again
     and Good with the one this suggests (recall.ts) first. Knowing the word is
     what the card is about; its ending is practised along the way and does
     not cost the card.
     The buttons under the card are the page's: they submit this card's form
     (id "recall-answer"), and the one marked data-give-up gives the step up.
     To a screen reader the field is named by what it asks for ("In Ukrainian:
     water"), so the question is heard as the focus lands in it, and what came
     of an answer is said by the card's own live region: it used to hear "Type
     the word", and after it only "back in 10 min, Again". -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { linkTo } from '#lib/link.ts';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import MetIn from '#lib/MetIn.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { headwordLatin } from '#lib/latin.ts';
	import { messagesFor, tagLabel } from '#lib/i18n.ts';
	import {
		around, asksForm, checkTyped, choicesFor, firstLetter, type Choice, type Recall, type Recalled
	} from '#lib/review/recall.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		info,
		recall,
		glosses,
		others,
		step = $bindable(),
		ondone,
		onplay,
		foot
	}: {
		info: WordCard;
		recall: Recall;
		/** The card's meanings, each once. */
		glosses: string[];
		/** The other words being reviewed, to offer beside this one when it is to be picked out. */
		others: readonly WordCard[];
		/** Which step is asked, for the page's buttons; 'done' once answered. */
		step: 'word' | 'form' | 'done';
		ondone: (recalled: Recalled) => void;
		onplay: (url: string) => void;
		/** What stands over the link to the dictionary once the card is answered. */
		foot?: Snippet<[WordCard]>;
	} = $props();

	const uid = $props.id();
	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let spelt = $derived(headwordLatin(info.headword));
	let gap = $derived(recall.gap && info.example ? recall.gap : null);
	let parts = $derived(gap && info.example ? around(info.example.uk, gap) : null);

	let typed = $state('');
	/** A first try at this step was near (the word) or the right word in another form (the sentence). */
	let nudged = $state(false);
	/** What was typed and not taken, shown struck through with the answer. */
	let missedWord = $state('');
	let missedForm = $state('');
	let word = $state<Recalled['word']>('missed');
	let form = $state<Recalled['form']>(null);
	let knewWord = $derived(word !== 'missed');

	/** Hints asked for: none, the first letter, the word among four. */
	let hint = $state<0 | 1 | 2>(0);
	/** Drawn when asked for, once, so they do not move while being read. */
	let choices = $state.raw<Choice[] | null>(null);
	let canChoose = $derived(new Set(others.map((card) => plain(card.word)).filter((w) => w !== plain(info.word))).size >= 3);
	let field: HTMLInputElement | undefined = $state();
	// "Choose from four" goes as it is pressed, and the focus with it: the first
	// of the four takes it, and is read after the name of the group
	let fromHint = false;

	// Focus must not scroll: on a phone the page would jump to the field
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	function finish() {
		step = 'done';
		ondone({ word, form });
	}

	function showLetter() {
		hint = 1;
		field?.focus({ preventScroll: true });
	}

	function showChoices() {
		choices = choicesFor(info, others, Math.random);
		if (!choices) return;
		fromHint = true;
		hint = 2;
	}

	function firstChoice(node: HTMLElement) {
		if (!fromHint) return;
		fromHint = false;
		focus(node);
	}

	/** Enter held down on "Choose from four" would go on to press the first of them. */
	function onceOnly(event: KeyboardEvent) {
		if (event.repeat && event.key === 'Enter') event.preventDefault();
	}

	/** Picked from four: right, and the sentence still asks for its form; wrong, and the card is answered. */
	function choose(choice: Choice) {
		if (step !== 'word') return;
		if (choice.word === info.word) {
			word = 'chosen';
			typed = '';
			nudged = false;
			if (gap && asksForm(info.word, gap)) step = 'form';
			else finish();
			return;
		}
		missedWord = choice.headword;
		word = 'missed';
		finish();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (step === 'done') return;
		const givingUp = event.submitter instanceof HTMLElement && 'giveUp' in event.submitter.dataset;
		if (step === 'word') {
			if (givingUp) return finish();
			if (!typed.trim()) return;
			const found = checkTyped(info.word, [], recall.forms, typed);
			if (found === 'close' && !nudged) {
				nudged = true;
				return;
			}
			if (found === 'right' || found === 'form') {
				word = hint ? 'hinted' : 'right';
				typed = '';
				nudged = false;
				// The sentence asks for something only where its form is not the word itself
				if (gap && asksForm(info.word, gap)) step = 'form';
				else finish();
				return;
			}
			missedWord = typed.trim();
			return finish();
		}
		// The form in the sentence
		if (!gap) return finish();
		if (givingUp) {
			form = 'missed';
			return finish();
		}
		if (!typed.trim()) return;
		const found = checkTyped(gap.plain, gap.also, recall.forms, typed);
		if (found === 'right') form = nudged ? 'helped' : 'right';
		else if ((found === 'form' || found === 'close') && !nudged) {
			nudged = true;
			return;
		} else {
			form = 'missed';
			missedForm = typed.trim();
		}
		finish();
	}

	/** A spelling that is one stressed form shows its stress; one that is two (води́, во́ди) shows none. */
	let filled = $derived(gap && gap.readings.length === 1 ? gap.readings[0].form : parts?.word ?? '');

	/** "genitive singular", or «родовий однина» */
	const named = (tags: string[]) => tags.map((tag) => tagLabel(m, settings.lang, tag)).join(' ');

	/** What a screen reader is told of an answer: of the form once that was asked, or else of the word. */
	let told = $derived.by(() => {
		if (step === 'word') return null;
		if (step === 'done' && form) return { right: form !== 'missed', answer: gap?.plain ?? '' };
		return { right: knewWord, answer: plain(info.headword) };
	});

	/** The hint for a second try at the form: the form's name where the spelling is one. */
	let formHint = $derived.by(() => {
		if (!gap) return '';
		const all = gap.readings.flatMap((reading) => reading.tags).filter((tags) => tags.length);
		return all.length === 1 ? m.review.recall.formIs(named(all[0])) : m.review.recall.formLook;
	});
</script>

<form id="recall-answer" class="recall" onsubmit={submit}>
	<!-- Enter in a field presses a form's first button: this one, which checks,
	     and not the page's "I don't know", which comes first under the card -->
	<button type="submit" class="ui-sr-only" tabindex="-1" aria-hidden="true">{m.review.recall.check}</button>
	{#if step === 'word'}
		<div class="ask">
			<p class="label" id="{uid}-ask">{m.review.recall.inUkrainian}</p>
			<!-- The first meaning large, any others under it, so three do not fill the card -->
			<p class="meaning" lang="en" id="{uid}-meaning">{glosses[0]}</p>
			{#if glosses.length > 1}<p class="also" lang="en" id="{uid}-also">{glosses.slice(1).join('; ')}</p>{/if}
			<p class="grammar" id="{uid}-grammar"><Grammar pos={info.pos} tags={info.tags} inline /></p>
			<input
				bind:this={field}
				bind:value={typed}
				class="ui-field word-field"
				type="text"
				lang="uk"
				aria-labelledby="{uid}-ask {uid}-meaning{glosses.length > 1 ? ` ${uid}-also` : ''}"
				aria-describedby="{uid}-grammar"
				placeholder={m.review.recall.typeWord}
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				maxlength="60"
				{@attach focus}
			/>
			<!-- в _ _ _, until the four come: beside them it would give the word away -->
			{#if hint === 1}
				<p class="letters" lang="uk" aria-hidden="true">{firstLetter(info.word)}</p>
			{/if}
			{#if hint === 2 && choices}
				<div class="choices" role="group" aria-label={m.review.recall.pick}>
					{#each choices as choice, i (choice.word)}
						<button
							type="button"
							class="ui-btn option"
							lang="uk"
							onkeydown={onceOnly}
							onclick={() => choose(choice)}
							{@attach i === 0 && firstChoice}
						>
							<span><Stressed text={choice.headword} /></span>
						</button>
					{/each}
				</div>
			{/if}
			<p class="note">
				<!-- The buttons stand outside it, or they would be read out with every change -->
				<span role="status">
					{#if hint === 1}<span class="ui-sr-only"><Mixed text={m.review.recall.startsWith(firstLetter(info.word).charAt(0))} />. </span>{/if}
					{nudged ? m.review.recall.close : m.review.recall.latin}
				</span>
				{#if hint === 0}
					<button type="button" class="link" onclick={showLetter}>{m.review.recall.firstLetter}</button>
				{:else if hint === 1 && canChoose}
					<button type="button" class="link" onclick={showChoices}>{m.review.recall.chooseFour}</button>
				{/if}
			</p>
		</div>
	{:else}
		<p class="word">
			<!-- Recalled: a tick; picked out from four: nothing; not known: a cross -->
			{#if word !== 'chosen'}
				<span class="mark" data-knew={knewWord}>
					<Icon name={knewWord ? 'check' : 'x'} size={20} />
					<span class="ui-sr-only">{knewWord ? m.alphabet.correct : m.alphabet.incorrect}</span>
				</span>
			{/if}
			<Headword text={info.headword} size="md" />
			{#if step === 'done' && info.audio_url}
				{@const url = info.audio_url}
				<button type="button" class="ui-icon-btn" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => onplay(url)}>
					<Icon name="speaker" />
				</button>
			{/if}
		</p>
		{#if missedWord}<p class="given">{m.review.recall.youTyped} <s lang="uk">{missedWord}</s></p>{/if}

		<div class="rest">
			{#if step === 'done'}
				<p class="grammar">
					<Grammar pos={info.pos} tags={info.tags} inline />
					<!-- By the same two settings as a card that is turned over -->
					{#if settings.roman === 'on' && spelt}<span class="roman">{spelt}</span>{/if}
					{#if settings.ipa === 'on' && info.ipa}<span class="ipa">{info.ipa}</span>{/if}
				</p>
				<p class="meaning small" lang="en">{glosses.join('; ')}</p>
			{/if}

			{#if info.example}
				<div class="example">
					<span class="english" lang="en" id="{uid}-english">{info.example.en}</span>
					{#if parts && gap}
						<p class="sentence" lang="uk">
							{#if step === 'done'}<Sentence text={parts.before} />{:else}{parts.before}{/if}{#if step === 'form'}<input
									bind:value={typed}
									class="blank"
									style:--letters={Math.max(gap.length, [...typed].length + 1)}
									type="text"
									aria-label={m.review.recall.typeForm}
									aria-describedby="{uid}-english"
									autocomplete="off"
									autocapitalize="off"
									autocorrect="off"
									spellcheck="false"
									maxlength="60"
									{@attach focus}
								/>{:else}<b class="filled" data-outcome={form ?? (knewWord ? 'right' : 'missed')}><Stressed text={filled} /></b>{/if}{#if step === 'done'}<Sentence text={parts.after} />{:else}{parts.after}{/if}
						</p>
					{:else}
						<p class="sentence" lang="uk">
							{#if step === 'done'}<Sentence text={info.example.uk} own={new Set(recall.forms)} />{:else}{info.example.uk}{/if}
						</p>
					{/if}
				</div>
			{/if}

			{#if step === 'form'}
				<p class="note" role="status">{nudged ? formHint : m.review.recall.formAsk}</p>
			{:else if gap && asksForm(info.word, gap)}
				{#if missedForm}<p class="given">{m.review.recall.youTyped} <s lang="uk">{missedForm}</s></p>{/if}
				<!-- води́ genitive singular · во́ди nominative plural, accusative plural -->
				<p class="readings">
					{#each gap.readings as reading, i (reading.form)}
						{#if i}<span aria-hidden="true">{' · '}</span>{/if}
						<span class="reading"><b lang="uk"><Stressed text={reading.form} /></b>
							{reading.tags.map(named).join(', ')}</span>
					{/each}
				</p>
			{/if}

			{#if step === 'done' && info.met}<MetIn met={info.met} />{/if}
			{#if step === 'done'}{@render foot?.(info)}<a class="more" href={linkTo(wordPath(info.word))}>{m.review.openWord}</a>{/if}
		</div>
	{/if}

	<!-- On the card from the start, empty: a live region that comes with its
	     words is often not read. The answers' button has the focus by then, and
	     says only when the card is back. The sentence is said here with its gap,
	     since the field in it can be named in one language only. -->
	<p class="ui-sr-only" aria-live="polite">
		{#key step}
			{#if told}
				{told.right ? m.alphabet.correct : `${m.alphabet.incorrect}. ${m.alphabet.answerIs}`}{told.right ? ': ' : ' '}<span
					lang="uk">{told.answer}</span
				>.
				{#if step === 'form' && parts}
					<span lang="uk">{parts.before}</span> ({m.review.recall.gap}) <span lang="uk">{parts.after}</span>
				{/if}
			{/if}
		{/key}
	</p>
</form>

<style>
	p {
		margin: 0;
	}

	.recall {
		display: grid;
		gap: 1rem;
		justify-items: center;
		text-align: center;
	}

	.ask {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		width: 100%;
	}

	.label,
	.note {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.meaning {
		font-size: var(--headword-md);
		font-weight: 600;
		line-height: 1.25;
		text-wrap: balance;
	}

	.meaning.small {
		font-size: var(--text-lg);
		font-weight: 400;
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

	/* The word to type: as wide as a long word, in the headwords' letters */
	.word-field {
		width: min(100%, 22rem);
		margin-top: 0.4rem;
		font-family: var(--font-headword);
		font-size: var(--text-xl);
		text-align: center;
	}

	.word-field::placeholder {
		font-family: var(--font-text);
		font-size: var(--text-lg);
		font-weight: 400;
	}

	.also {
		color: var(--ink-2);
		text-wrap: balance;
	}

	/* The text letters, not the headwords': in those б looks like a 6 */
	.letters {
		font-family: var(--font-text);
		font-size: var(--text-xl);
		font-weight: 600;
		white-space: pre;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem;
		width: min(100%, 22rem);
	}

	.option {
		justify-content: center;
		font-family: var(--font-headword);
		font-size: var(--text-lg);
	}

	/* A hint is asked for in passing, as /practice asks for the case */
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.link:hover {
		text-decoration: underline;
	}

	.word {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.25rem 0.5rem;
	}

	.mark {
		display: inline-flex;
		color: var(--right);
	}

	.mark[data-knew='false'] {
		color: var(--stress);
	}

	.given {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.given s {
		color: var(--stress);
		font-family: var(--font-headword);
	}

	/* Under the word, ruled off as the turned card's answer is */
	.rest {
		display: grid;
		justify-items: center;
		gap: 0.75rem;
		width: 100%;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	.example {
		display: grid;
		gap: 0.35rem;
	}

	.english {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.sentence {
		font-family: var(--font-headword);
		font-size: var(--text-xl);
		font-weight: 600;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	/* The gap is the field, in the sentence's own letters, as on /practice
	   (PracticeGap.svelte): a soft flag fill over a rule to write on */
	.blank {
		display: inline-block;
		width: calc(clamp(4, var(--letters), 12) * 0.62em);
		max-width: 100%;
		margin-inline: 0.1em;
		padding: 0;
		border: 0;
		border-bottom: 2px solid var(--flag-line);
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		color: var(--ink);
		font: inherit;
		line-height: 1.2;
		text-align: center;
		caret-color: var(--ink);
	}

	.blank:focus-visible {
		outline: none;
		border-bottom-color: var(--accent);
	}

	.filled {
		padding: 0 0.2em;
		border-radius: var(--radius-sm);
		background: var(--right-soft);
		color: var(--right);
		font-weight: 800;
	}

	.filled[data-outcome='missed'] {
		background: none;
		color: inherit;
		box-shadow: inset 0 -2px 0 var(--stress);
	}

	.readings {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.reading b {
		color: var(--ink);
	}

	.more {
		font-size: var(--text-sm);
	}
</style>
