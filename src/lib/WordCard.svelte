<!-- One search result. The headword and the arrow both lead to the word's
     page; the meanings stay plain text so they can be selected and copied.
     How common the word is stands at the right end of the grammar line, as
     it does on the word's own page. A result found through an inflected form
     says which form along its lower edge:

       Form found: руки́ genitive singular · ру́ки nominative, accusative, vocative plural

     An old word (every meaning that matched is dated, archaic or obsolete)
     says so in a badge beside the headword, and its headword and meanings
     are set in the muted grey: свейський under шведський for "swedish". -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import { askJson, posting } from '#lib/ask.ts';
	import { linkTo } from '#lib/link.ts';
	import { groupMatched } from '#lib/forms.ts';
	import { lengthStep, longestPart } from '#lib/headword.ts';
	import { messagesFor, tagLabel } from '#lib/i18n.ts';
	import type { SearchResult } from '#lib/search/search.ts';
	import { shownMeanings } from '#lib/search/meanings.ts';
	import type { Suggestion } from '#lib/search/suggest.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { headwordLatin } from '#lib/latin.ts';
	import { useSettings } from '#lib/settings.ts';
	import { mergeProps } from 'bits-ui';
	import AddWord from './AddWord.svelte';
	import { canAddWord } from '#lib/suggest.ts';
	import FrequencyMeter from './FrequencyMeter.svelte';
	import Grammar from './Grammar.svelte';
	import Headword from './Headword.svelte';
	import Icon from './Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import { wordPath } from '#lib/search/slug.ts';
	import { useHear } from '#lib/hear.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { deviceVoice } from '#lib/speak.ts';
	import { takeTurn } from '#lib/turn.ts';
	import { meaningKey } from '#lib/meaning.ts';
	import SaveButton from './SaveButton.svelte';
	import Stressed from './Stressed.svelte';
	import Tip from './Tip.svelte';
	import Translation from './Translation.svelte';

	// What a card needs of an entry: a search result, a guess, or the word of
	// the day all have it
	type CardEntry = Pick<SearchResult, 'word' | 'headword' | 'pos' | 'tags' | 'head_forms' | 'glosses' | 'freq_rank'> &
		Partial<Pick<SearchResult, 'vesum_only' | 'matched_forms' | 'matched_glosses' | 'rude' | 'local'>>;

	let {
		entry,
		framed = true,
		hideMeanings = false,
		pron
	}: {
		entry: SearchResult | Suggestion | CardEntry;
		/** Off when the card sits inside a frame of its own (WordOfDay.svelte) */
		framed?: boolean;
		/** Blur each meaning until pressed, with "Hide translations" on: a word
		    the learner did not ask for can be guessed before it is read */
		hideMeanings?: boolean;
		/** Its phonetic spelling; given, the card has a line for it and for the Latin
		    letters, each shown as the
		    settings ask (the word of the day); a search result leaves them to the word's page */
		pron?: { ipa: string | null };
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	// Two meanings in full, each on a line of its own, and how many more the
	// word's page has: a third cut short told less than the first two whole
	// (user, 2026-11-14)
	const SHOWN = 2;
	// For an English search one of them is the meaning that was searched for,
	// and it is set apart: "camera" is the fourth meaning of ка́мера, and its
	// card said only "cell" and "chamber" (105 of 1,380 results, 2026-12-22)
	let shown = $derived(shownMeanings(entry.glosses.length, 'matched_glosses' in entry ? entry.matched_glosses : undefined, SHOWN));
	/** The meaning a flashcard of it shows first: the one searched for, or else the first */
	let meant = $derived(entry.glosses[(shown.find((each) => each.sought) ?? shown[0])?.at ?? 0]);
	let more = $derived(entry.glosses.length - shown.length);
	// "(vulgar)" before a rude meaning, as the word's page says it: without it
	// су́ка's "bitch, fucker" stood in a search row like any other meaning
	let rude = $derived('rude' in entry ? entry.rude : undefined);
	// "(Southwestern)" before кобі́та's "woman", which stood there as the ordinary word (2026-12-22)
	let local = $derived('local' in entry ? entry.local : undefined);
	const marks = (at: number) => [rude?.[at], local?.[at]].filter((tag) => tag != null);
	// A VESUM-only word has no entry, so nothing to save; its page has its forms and no meaning.
	let vesumOnly = $derived('vesum_only' in entry && entry.vesum_only === true);
	// Present when the query was an inflected form of this word. Empty when
	// only VESUM knew that: it tells the word, not which of its forms.
	let matched = $derived(
		'matched_forms' in entry && entry.matched_forms
			? groupMatched(entry.matched_forms, 4, settings.lang === 'en' ? undefined : (tag) => tagLabel(m, settings.lang, tag))
			: null
	);

	// The word that was searched for, when it led here without being one of
	// this word's forms: a reflexive verb, a word on this word's head line, or
	// a Russian word or surzhyk this word is the Ukrainian for (криша, on дах).
	let through = $derived('through' in entry ? entry.through : undefined);
	// For a non-standard word, the other Ukrainian words to say instead: осуд
	// and суд beside вирок, for приговор
	let also = $derived(
		'use' in entry && entry.use ? entry.use.filter((u) => u.word.replace(/\u0301/g, '') !== entry.word) : []
	);
	// A Russian word or surzhyk with no Ukrainian word to offer: the stub, its word greyed
	let distorted = $derived(vesumOnly && 'kind' in entry && entry.kind === 'distorted');

	let roman = $derived(settings.roman === 'on' && pron ? headwordLatin(entry.headword) : null);
	let ipa = $derived(settings.ipa === 'on' ? pron?.ipa : null);

	// dated, archaic or obsolete; only a search result says
	let old = $derived('old' in entry ? entry.old : undefined);

	// How long the word is decides, on a phone, how large it is set and where the buttons go (styles, below)
	let letters = $derived(longestPart(entry.headword));

	// Hearing it. A result does not say whether a person has recorded the word,
	// so the browser's voice reads it. Many computers have no Ukrainian voice:
	// there the recording is asked for, where before nothing sounded at all.
	const hear = useHear();
	const tellSilent = useTellSilent();
	/** What drops the answer that is waited for. */
	let forget = () => {};

	function say() {
		hear(entry.word, null, (how) => {
			// A browser with no voices at all fails instead of naming none
			if (how === 'voiceless' || how === 'failed') void hearRecording();
		});
	}

	async function hearRecording() {
		let wanted = true;
		forget = () => (wanted = false);
		// Another word pressed meanwhile, on any card, is the one to be heard
		takeTurn(forget);
		try {
			const { words } = await askJson<{ words: WordCard[] }>('/api/words/cards', posting({ words: [entry.word] }));
			if (!wanted) return;
			// One entry comes for a spelling: за́мок is not to be heard under замо́к
			const found = words.find(({ headword }) => headword === entry.headword);
			if (found?.audio_url) hear(entry.word, found.audio_url);
			else tellSilent(deviceVoice() ? 'failed' : words.length && !found ? 'elsewhere' : 'voiceless');
		} catch {
			if (wanted) tellSilent('failed');
		}
	}

	onDestroy(() => forget());
</script>

{#snippet led(t: NonNullable<typeof through>)}
	{#if t.kind === 'nonstandard'}
		<!-- ~~криша~~ is not standard Ukrainian. Also: осуд, суд (option C, user's pick, 2026-11-17) -->
		<span class="form"><s lang="uk"><b>{t.word}</b></s> {m.card.through.nonstandard}</span>
		{#if also.length}
			<span class="form">
				{m.card.alsoUse}
				{#each also as u, i (u.word)}{#if i}{', '}{/if}{#if u.has_entry}<a class="also" lang="uk" href={linkTo(wordPath(u.word.replace(/\u0301/g, '')))}><Stressed text={u.word} /></a>{:else}<span lang="uk"><Stressed text={u.word} /></span>{/if}{/each}
			</span>
		{/if}
	{:else}
		<span class="form"><b lang="uk"><Stressed text={t.word} /></b> {m.card.through[t.kind]}</span>
	{/if}
{/snippet}

<article
	class={['up-to-' + lengthStep(letters), framed && 'ui-card', vesumOnly && 'plain', old && 'old', distorted && 'distorted']}
	style:--letters={letters}
>
	<div class="word">
		<Headword text={entry.headword} href={wordPath(entry.word)} />
		<Tip label={m.card.play}>
			{#snippet trigger(props)}
				<button
					{...mergeProps(props, { onclick: say })}
					type="button"
					class="ui-icon-btn play"
					aria-label={m.card.play}
				>
					<Icon name="speaker" size={20} />
				</button>
			{/snippet}
		</Tip>
		{#if old}<span class="ui-badge">{tagLabel(m, settings.lang, old)}</span>{/if}
	</div>

	<div class="meta">
		{#if roman || ipa}
			<p class="pron">
				{#if roman}<span>{roman}</span>{/if}
				{#if ipa}<span class="ipa">{ipa}</span>{/if}
			</p>
		{/if}
		<Grammar pos={entry.pos} tags={entry.tags} headForms={entry.head_forms} brief />
	</div>

	<div class="glosses">
		{#if vesumOnly}
			<i>{'kind' in entry && entry.kind ? m.card.kind[entry.kind] : m.card.noEntry}</i>
			<!-- A real word with no entry: a reader may know what it means. Not for
			     one VESUM calls distorted (таможня), which should not get an entry. -->
			{#if !('kind' in entry && entry.kind === 'distorted') && canAddWord(entry.word)}
				<div class="add"><AddWord word={entry.word} label={m.addWord.addMeaning} /></div>
			{/if}
		{:else}
			<!-- The numerals are drawn, not text: copied, the meanings read one
			     to a line -->
			<ol class="ui-senses" class:pressed={hideMeanings && settings.blur === 'on'}>
				{#each shown as { at, sought } (at)}
					{@const gloss = entry.glosses[at]}
					<li lang="en" class:sought style:counter-set="sense {at + 1}">{#if marks(at).length}<i class="mark" lang={settings.lang}>({marks(at).map((tag) => tagLabel(m, settings.lang, tag)).join(', ')})</i>{' '}{/if}{#if hideMeanings}<Translation text={gloss} muted={false} />{:else}<Mixed text={gloss} lang="en" />{/if}</li>
				{/each}
			</ol>
			{#if more > 0}
				<a class="more" href={linkTo(wordPath(entry.word))}>{m.card.moreMeanings(more)}</a>
			{/if}
		{/if}
	</div>

	{#if !vesumOnly}
		<div class="freq"><FrequencyMeter rank={entry.freq_rank} /></div>

		<div class="actions">
			<SaveButton word={entry.word} headword={entry.headword} meaning={meaningKey(entry, meant)} size={20} />
			<a class="ui-icon-btn" href={linkTo(wordPath(entry.word))} aria-label={m.card.details} title={m.card.details}>
				<Icon name="chevron-right" size={20} />
			</a>
		</div>
	{/if}

	{#if matched}
		<p class="found" class:wrap={!matched.groups.length && through}>
			{#if matched.groups.length}
				{m.card.formFound}
				{#each matched.groups as group, i (group.form)}
					{#if i}<span class="dot" aria-hidden="true">·</span>{/if}
					<span class="form"><b lang="uk"><Stressed text={group.form} /></b> {group.labels.join('; ')}</span>
				{/each}
				{#if matched.more}<span class="form">{m.card.moreForms(matched.more)}</span>{/if}
			{:else if through}
				{@render led(through)}
			{:else}
				{m.card.someForm}
			{/if}
		</p>
	{:else if through}
		<!-- Found by a word this word's head line names: історично, its adverb -->
		<p class="found wrap">
			{@render led(through)}
		</p>
	{/if}
</article>

<style>
	.mark {
		color: var(--muted);
	}

	article {
		/* As wide as .ui-icon-btn is (app.css) */
		--button: 2.25rem;
		--arrow: var(--button);

		display: grid;
		/* 18rem: кавалерійський with its play button fits on one line */
		grid-template-columns: minmax(0, 18rem) minmax(0, 1fr) auto;
		grid-template-areas:
			'word glosses actions'
			'meta glosses freq'
			'found found found';
		align-items: center;
		gap: 0 1rem;
		padding: 0.45rem 0.4rem 0.5rem 1rem;
		transition: border-color var(--duration);
	}

	@media (pointer: coarse) {
		article {
			--button: 2.75rem;
		}
	}

	@media (hover: hover) {
		article:not(.plain):hover {
			border-color: var(--border-strong);
		}
	}

	/* Half see-through: lighter than a real entry, and still readable over a photo */
	.plain {
		border-style: dashed;
		background: color-mix(in srgb, var(--surface) 55%, transparent);
		box-shadow: none;
	}

	.word {
		grid-area: word;
		display: flex;
		align-items: center;
		gap: 0.15rem;
		min-width: 0;
	}

	.play {
		color: var(--play);
	}

	/* An old word stands back: its headword, stress included, and its meanings
	   in the muted grey, closer to the page (user's pick, 2026-11-16) */
	.old .word :global(.headword),
	.old .word :global(.headword *),
	.old .glosses {
		color: var(--muted);
	}

	/* On a phone the badge goes under the headword rather than squeeze it:
	   "вийшло з ужитку" beside свейський broke the word over three lines */
	.old .word {
		flex-wrap: wrap;
	}

	.word .ui-badge {
		margin-left: 0.35rem;
	}

	.meta {
		grid-area: meta;
		min-width: 0;
	}

	/* As on the word's page, under the headword: vodá  [wɔˈda] */
	.pron {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.75rem;
		margin: 0 0 0.1rem;
		color: var(--ink-2);
	}

	.ipa {
		color: var(--muted);
		font-family: var(--font-ipa);
	}

	.add {
		margin-top: 0.6rem;
	}

	.glosses {
		grid-area: glosses;
		padding-left: 1.25rem;
		border-left: 1px solid var(--border);
		color: var(--ink-2);
		font-size: var(--text-lg);
		line-height: 1.4;
	}

	/* "1." hanging in the margin, so the meanings' words line up. A word with
	   one meaning has no number. */
	/* The word page spaces its meanings apart; two short ones here read as
	   one block */
	.glosses :global(.ui-senses) {
		gap: 0.1rem;
	}

	/* Each blurred meaning is a button, and two of them stood 23px apart under
	   the word of the day, too close for a finger (PageSpeed, 2026-12-23). The
	   line is made taller rather than the button, so the numeral stays level
	   with its meaning. */
	.glosses .pressed {
		line-height: max(1.4em, 24px);
	}

	.glosses :global(.ui-senses > li) {
		padding-left: 1.3em;
	}

	.glosses :global(.ui-senses > li::before) {
		content: counter(sense) '.';
	}

	.glosses :global(.ui-senses > li:only-child) {
		padding-left: 0;
	}

	.glosses :global(.ui-senses > li:only-child::before) {
		content: none;
	}

	/* The meaning searched for, where it is not the word's first */
	.sought {
		color: var(--ink);
		font-weight: 600;
	}

	/* Quiet, as the related-word links are: it is there for who wants it */
	.more {
		display: inline-block;
		padding: 0.2rem 0 0.2rem 1.3em;
		color: var(--muted);
		font-size: var(--text-sm);
		text-decoration: underline;
		text-decoration-color: var(--border-strong);
		text-underline-offset: 3px;
	}

	/* Under the buttons, on the line of the grammar, and pushed to the same
	   right edge as the arrow above it. As wide as the longest rank (#16,580):
	   every card's last column is then the same width, and the ranks of a list
	   of results line up like a column of figures. */
	.freq {
		grid-area: freq;
		display: flex;
		justify-content: flex-end;
		box-sizing: border-box;
		min-width: 5.2rem;
		padding-right: 0.6rem;
	}

	.actions {
		grid-area: actions;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		/* Room for three buttons, though a word that is not saved has two (no
		   list button): saving one then moves nothing, and saved and unsaved
		   results are laid out alike */
		min-width: calc(2 * var(--button) + var(--arrow));
	}

	/* Which form of the word the search found: a remark along the card's lower
	   edge, set off by a dashed rule so it is not read as one of the meanings */
	.found {
		grid-area: found;
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.45rem;
		margin: 0.3rem 0.5rem 0 0;
		padding-top: 0.3rem;
		border-top: 1px dashed var(--border);
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.found b {
		color: var(--ink-2);
		font-size: 1rem;
	}

	/* The other Ukrainian words, quiet as the related-word links are */
	.also {
		color: var(--ink-2);
		text-decoration: underline;
		text-decoration-color: var(--border-strong);
		text-underline-offset: 3px;
	}

	/* A Russian word or surzhyk with nothing to offer: its word stands back */
	.distorted .word :global(.headword),
	.distorted .word :global(.headword *) {
		color: var(--muted);
	}

	/* Phones: the word and its buttons share one line, the grammar has the line
	   under it with how common the word is at its end, and the meanings go under
	   that across the full width. The grammar stood beside the word until
	   2026-11-14 and was cut short there: with a phone's text set larger, трáвма
	   left room for "noun · fe" only. On a line of its own it wraps if it must.
	   The rank (#233) is left to the word's page; the bars say enough here. The
	   form found keeps to one line.

	   Every result has this one shape, whether its word is short or long, saved
	   or not. The buttons went under the word wherever the two did not fit side
	   by side, which left an empty line beside them: фотографія had it and фото
	   did not, and saving a word could bring it about (user, 2026-12-24). So
	   the bars left the word's line, the arrow is narrower (the word itself is
	   the same link), and a word that is still too long is set smaller, down to
	   the size a headword has in a list.

	   In em (600px at the usual 16px), which a media query measures in the
	   browser's own text size: with that set to 24px, the three columns stayed
	   on an 820px tablet and the bookmark and the rank were printed over the
	   meanings (2026-12). Such a reader now gets this layout up to 900px. */
	@media (max-width: 37.5em) {
		article {
			--arrow: 1.75rem;

			container: card / inline-size;
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas: none;
			gap: 0;
			padding: 0.4rem 0.3rem 0.55rem 0.8rem;
		}

		.word {
			container-type: inline-size;
			grid-row: 1;
			grid-column: var(--word-columns, 1);
			padding-right: var(--word-end, 0);
		}

		/* With no buttons and no bars it has the whole width */
		.plain .word {
			grid-column: 1 / -1;
			padding-right: 0;
		}

		/* The line, less the play button, over the letters of the word, each
		   0.72 of the font size: more than on the word's own page (0.66,
		   measured in Headword.svelte), for the short words of wide letters
		   that a 320px phone broke (швидкий, Кришана). Of the 14,238 headwords
		   of the small dictionary, none breaks on a 390px phone. */
		.word :global(.headword) {
			font-size: clamp(var(--headword-sm), calc((100cqi - 2.9rem) / (var(--letters) * 0.72)), var(--headword-md));
		}

		.actions {
			grid-row: var(--buttons-row, 1);
			align-self: start;
			grid-column: 2;
		}

		.actions > a {
			width: var(--arrow);
		}

		.glosses,
		.found {
			grid-column: 1 / -1;
			min-width: 0;
		}

		/* Its right end is kept for the bars, which lie over the same cell */
		.meta {
			grid-row: 2;
			grid-column: var(--meta-columns, 1 / -1);
			margin-bottom: 0.2rem;
			padding-right: var(--meta-end, 1.75rem);
			font-size: var(--text-xs);
			line-height: 1.3;
		}

		.freq {
			grid-row: var(--bars-row, 2);
			grid-column: 1 / -1;
			align-self: var(--bars-align, start);
			justify-self: var(--bars-side, end);
			min-width: 0;
			padding: 0.1rem 0.35rem 0 0;
		}

		.freq :global(.freq > span:not(.tier)) {
			display: none;
		}

		.glosses {
			grid-row: var(--glosses-row, 3);
			padding: 0 0.5rem 0 0;
			border-left: 0;
			font-size: 1rem;
			line-height: 1.35;
		}

		.found {
			display: block;
			grid-row: var(--found-row, 4);
			margin-top: 0.15rem;
			padding-top: 0;
			overflow: hidden;
			border-top: 0;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		/* A sentence saying how the word was reached (походити — подано як
		   доконаний вид…) means nothing cut short, so it may wrap */
		.found.wrap {
			white-space: normal;
		}
	}

	/* A word too long for that even at its smallest has the line to itself,
	   bars at its end, and its buttons stand at the end of the grammar's line,
	   so there is no empty line here either. How wide a card has to be for the
	   word and the buttons side by side: 0.68 of 1.2rem a letter, 2.9rem for
	   the play button and 7.25rem for the others (tests/headword.test.ts). On a
	   390px phone that is 15 letters and more, 1 word in 100; on a 320px one it
	   is 9 and more. In rem, so a larger text counts as a smaller phone.
	   28.2rem is 22 letters, конкурентоспроможність. */
	@container card (max-width: 16.7rem) {
		.up-to-8 > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	@container card (max-width: 19.2rem) {
		.up-to-11 > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	@container card (max-width: 21.6rem) {
		.up-to-14 > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	@container card (max-width: 22.4rem) {
		.up-to-15 > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	@container card (max-width: 24.9rem) {
		.up-to-18 > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	@container card (max-width: 28.2rem) {
		.up-to-more > * {
			--word-columns: 1 / -1;
			--buttons-row: 2;
			--meta-columns: 1;
			--bars-row: 1;
			--bars-align: center;
			--word-end: 1.75rem;
			--meta-end: 0;
		}
	}

	/* Text set at one and a half its size or more: the grammar needs its line for itself, and
	   the bars and the buttons share the next one, for every word alike */
	@container card (max-width: 15rem) {
		article[class] > * {
			--word-columns: 1 / -1;
			--meta-columns: 1 / -1;
			--word-end: 0;
			--meta-end: 0;
			--buttons-row: 3;
			--bars-row: 3;
			--bars-side: start;
			--bars-align: center;
			--glosses-row: 4;
			--found-row: 5;
		}
	}
</style>
