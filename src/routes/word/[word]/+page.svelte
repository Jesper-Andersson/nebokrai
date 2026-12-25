<!-- A word's page: for each entry of the spelling, how common it is, the
     headword with its actions, how it is said, and its grammar in one italic
     line; then two columns. The left has what a reader comes for: the first
     meanings (the rest behind a closed row), example sentences and the words
     related to it. The right has the form tables behind tabs
     (FormTables.svelte) and the etymology, closed. On a phone the two stack.
     A spelling with several entries gets a list of them first.

     A word only VESUM knows (книжечка) has no entry: its page is the headword,
     the grammar line, a band saying there is no meaning yet, and the table
     at full width (option A, 2026-11-18). -->
<script lang="ts">
	import { barePath } from '#lib/address.ts';
	import { linkTo } from '#lib/link.ts';
	import { withoutTree } from '#lib/etymology.ts';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { mergeProps } from 'bits-ui';
	import AlikeNote from '#lib/AlikeNote.svelte';
	import HomeNote from '#lib/HomeNote.svelte';
	import AddWord from '#lib/AddWord.svelte';
	import FormTables from '#lib/FormTables.svelte';
	import FrequencyMeter from '#lib/FrequencyMeter.svelte';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import RecordCompare from '#lib/RecordCompare.svelte';
	import RelatedWords from '#lib/RelatedWords.svelte';
	import { meaningKey } from '#lib/meaning.ts';
	import SaveButton from '#lib/SaveButton.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import ShareButton from '#lib/ShareButton.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import SuggestEdit from '#lib/SuggestEdit.svelte';
	import Term from '#lib/Term.svelte';
	import Tip from '#lib/Tip.svelte';
	import Translation from '#lib/Translation.svelte';
	import EditedNote from '#lib/EditedNote.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PhraseList from '#lib/PhraseList.svelte';
	import { commonsPage } from '#lib/commons.ts';
	import { formTables } from '#lib/forms.ts';
	import {
		RELATED_HEAD_FORMS, RELATED_ROW_TERMS, casePath, headFormLabel, headFormPlace, otherFormLabel, remarkTags, termOf,
		type CaseId, type TermId
	} from '#lib/grammar.ts';
	import { formName, messagesFor, posLabel, tagLabel } from '#lib/i18n.ts';
	import { UNCHECKED } from '#lib/labels.ts';
	import { answerPath, termOf as englishOf } from '#lib/in-ukrainian/list.ts';
	import { headwordLatin } from '#lib/latin.ts';
	import { lastSearch } from '#lib/last-search.ts';
	import { CASE_NAMES, askOf, governmentOf } from '#lib/practice/government.ts';
	import { PRESENT_TENSE, introPath, prepositionCases } from '#lib/practice/intros.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { phrasesOf, type Relation, type Sense, type WordEntry } from '#lib/search/word.ts';
	import { FROM_TRANSLATIONS, FROM_UK_WIKTIONARY, isThin } from '#lib/search/word.ts';
	import type { VesumWord } from '#lib/search/vesum-word.ts';
	import { trailData, vesumDescription, vesumTitle, wordDescription, wordTitle, wordTrail } from '#lib/word-seo.ts';
	import { canAddWord } from '#lib/suggest.ts';
	import { useSettings } from '#lib/settings.ts';
	import { play as playWord } from '#lib/speak.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { silence } from '#lib/turn.ts';
	import { differOnlyByStress, stressMoved, stressShift } from '#lib/stress.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const settings = useSettings();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	// "Back to search" returns to the results the reader came from (/?q=voda),
	// not to an empty box. Going on from one word to a related one keeps that
	// search; arriving from anywhere else there is none to return to.
	let back = $state('/');
	afterNavigate(({ from }) => {
		const left = from?.url && barePath(from.url.pathname);
		if (left === '/') back = '/' + lastSearch();
		else if (!left?.startsWith('/word/')) back = '/';
	});

	// Which case a verb asks of its noun (practice/government.ts), under the
	// grammar line: takes · кому? (dative) · за що? (accusative). The question
	// is how Ukrainian schools name a case, the word in brackets how an English
	// speaker looks it up. Each leads to the page that explains it: the lesson
	// where the verb is practised, else the page of the case. A preposition's
	// line names its cases alone: у takes · locative · accusative.
	const caseName = (id: CaseId) => m.grammar.terms[id].name.toLocaleLowerCase(settings.lang);
	const takesOf = (entry: WordEntry) => {
		if (entry.pos === 'verb' || entry.pos === 'adj') {
			return governmentOf(entry.word, entry.senses[0]?.gloss).map((pattern) => ({
				ask: askOf(pattern),
				// "знахідний" is enough in brackets, without "відмінок" after each
				name: caseName(CASE_NAMES[pattern.case]).replace(' відмінок', ''),
				href: pattern.lesson ? introPath(pattern.lesson) : casePath(CASE_NAMES[pattern.case])
			}));
		}
		if (entry.pos === 'prep') {
			return prepositionCases(entry.word).map((each) => ({
				ask: caseName(each.case),
				href: introPath(each.lesson),
				lang: settings.lang
			}));
		}
		return [];
	};

	const wiktionary = (word: string) =>
		`https://en.wiktionary.org/wiki/${encodeURIComponent(word)}#Ukrainian`;
	// An entry made from translation tables has no page of its own there: this
	// search lists the English pages whose tables name it.
	const wiktionaryMentions = (word: string) =>
		`https://en.wiktionary.org/w/index.php?search=${encodeURIComponent(`"${word}"`)}&fulltext=1&ns0=1`;
	// An entry made from Ukrainian Wiktionary: its page there, which lists the authors
	const ukWiktionary = (word: string) => `https://uk.wiktionary.org/wiki/${encodeURIComponent(word)}`;

	// The radio (RadioPlayer.svelte) may be playing: it is turned down for as
	// long as the word sounds, so the word can be heard over it.
	const tellSilent = useTellSilent();
	beforeNavigate(silence);
	function play(entry: WordEntry) {
		const unduck = radio.duck();
		playWord(entry.word, entry.audio_url, (how) => {
			unduck();
			tellSilent(how);
		});
	}

	// The synonyms or antonyms of one meaning of an entry, or (n null) of the
	// entry as a whole.
	const named = (entry: WordEntry, kind: 'synonym' | 'antonym', n: number | null) =>
		entry.relations.filter((x) => x.kind === kind && x.sense_n === n);

	// The spellings an example sentence can have this entry's word in: the word
	// and its forms of one word (буду читати is two, and буду is not читати).
	const ownForms = (entry: WordEntry) =>
		new Set([entry.word, ...entry.forms.map((f) => f.form).filter((form) => !form.includes(' '))].map(plain));

	// The meanings shown before the closed row of the rest. Three fill the first
	// screen beside the tables and are usually enough; брати has 25.
	const FIRST_MEANINGS = 3;

	// A meaning with a usage note after a semicolon ("to take, to grab; but
	// while брати is generic, дістати means…") is the meaning and, smaller, the
	// note. A short second half ("water; liquid") is part of the meaning.
	function splitGloss(gloss: string): [string, string | null] {
		const at = gloss.indexOf('; ');
		if (at < 0 || gloss.length - at < 60) return [gloss, null];
		const note = gloss.slice(at + 2).trim();
		return [gloss.slice(0, at), note.charAt(0).toUpperCase() + note.slice(1)];
	}

	// The etymology's opening words, beside its closed row: "From Old East Slavic бьрати"
	function etymologyHint(text: string): string {
		const first = text.split(/[,.;(\n]/)[0].trim();
		return first.length > 48 ? `${first.slice(0, 46).trimEnd()}…` : first;
	}

	// The forms beside the headword that are words of their own (водяни́й,
	// води́ця), as rows of Related words, in the order of RELATED_HEAD_FORMS
	function relatedRows(
		entry: WordEntry,
		hasTables: boolean
	): { label: string; term?: TermId; words: Relation[] }[] {
		const related = entry.head_forms.filter((f) => headFormPlace(f.tags, hasTables) === 'related');
		return RELATED_HEAD_FORMS.map((key) => ({
			label: m.word.relatedRows[key] ?? key,
			term: RELATED_ROW_TERMS[key],
			words: related
				.filter((f) => headFormLabel(f.tags).key === key)
				.map((f): Relation => ({ kind: 'derived', sense_n: null, word: f.form, tags: [], has_entry: f.has_entry }))
		})).filter((row) => row.words.length);
	}

	// The second column: the tables and the etymology. A page without either
	// keeps the narrower width of one column of text.
	const hasSide = (entry: WordEntry) => entry.forms.length > 0 || Boolean(entry.etymology);
	let wide = $derived(data.entries.some(hasSide) || data.vesum.some((w) => w.forms.length > 0));
	const VESUM_LICENCE = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';
	const VESUM_SITE = 'https://vesum.nlp.net.ua/';
	/** Which word of the page has its "why is there no meaning" open, by its place. */
	let whyOpen = $state<number | null>(null);
	// A distorted word (таможня) gets no "Add a meaning": it should not get an entry.
	const askable = (w: VesumWord) => w.kind !== 'distorted' && canAddWord(w.word);

	// The list of entries names each headword only when they are not all the
	// same (за́мок and замо́к, or а, А and -а behind one address).
	// The entry whose parts can be pressed to suggest a correction (the pencil
	// beside its headword), by its id; one entry at a time.
	let suggesting = $state<number | null>(null);

	// The entry whose recording the learner compares themselves with, by its id;
	// one at a time, as there is one microphone.
	let recording = $state<number | null>(null);

	/** The lists by letter that lead to this word. None for a word only VESUM knows: it is in no list. */
	let trail = $derived(data.entries.length ? wordTrail(m, data.entries[0].word) : []);

	let varied = $derived(new Set(data.entries.map((e) => e.headword)).size > 1);
	let stressedApart = $derived(
		data.entries.some((a, i) => data.entries.slice(i + 1).some((b) => differOnlyByStress(a.headword, b.headword)))
	);
</script>

<!-- A spelling with several entries is described by its most common one -->
{#if data.entries.length}
	<PageMeta title={wordTitle(m, data.entries[0])} description={wordDescription(m, data.entries[0])} />
{:else}
	<PageMeta title={vesumTitle(m, data.vesum[0])} description={vesumDescription(m, data.vesum[0])} />
{/if}
<!-- 390,000 pages with no meaning would read as thin content: kept out of search engines -->
<svelte:head>
	{#if !data.entries.length}<meta name="robots" content="noindex" />
	{:else}{@html trailData(page.url.origin, trail, data.entries[0].word, settings.lang)}{/if}
</svelte:head>

<div class="ui-page" class:wide>
	<div class="top">
		<p class="back">
			<a href={linkTo(back)}><Icon name="arrow-left" size={16} />{m.word.back}</a>
		</p>
		<!-- The lists the word stands in: a reader browses on from it, and a
		     search engine sees where it belongs. "Back to search" was the only
		     way on from the head of the page. -->
		{#if trail.length}
			<nav class="lists" aria-label={m.word.lists}>
				<span class="trail">
					{#each trail as step, i (step.path)}
						{#if i}<span class="step"><Icon name="chevron-right" size={14} /></span>{/if}
						<a href={linkTo(step.path)}><Mixed text={step.name} /></a>
					{/each}
				</span>
				{#if data.common}<a href={linkTo(data.common)}>{m.word.common}</a>{/if}
			</nav>
		{/if}
	</div>

	<!-- стан is a noun five times over: say so before the first entry -->
	{#if data.entries.length > 1}
		{#if stressedApart}<p class="apart">{m.word.sameSpelling}</p>{/if}
		<nav class="entries" aria-label={m.word.entries}>
			{#each data.entries as entry, i (entry.id)}
				<a href="#entry-{entry.id}">
					<span class="n">{i + 1}</span>
					{#if varied}<b lang="uk"><Stressed text={entry.headword} /></b>{/if}
					<b>{posLabel(m, entry.pos)}</b>
					<span class="gloss">{entry.senses[0]?.gloss ?? ''}</span>
				</a>
			{/each}
		</nav>
	{/if}

	<!-- город is a city in Russian, and горо́д a vegetable garden here -->
	{#if data.alikes.length}
		<div class="alikes">
			{#each data.alikes as note (note.lang)}<p><AlikeNote {note} /></p>{/each}
			<p><a href={linkTo('/look-alikes')}>{m.alike.more}</a></p>
		</div>
	{/if}

	<!-- кобіта is said in the west, and жі́нка everywhere -->
	{#if data.home}
		<div class="alikes">
			<p><HomeNote note={data.home} /></p>
			<p><a href="{linkTo('/from-home')}#words">{m.fromHome.more}</a></p>
		</div>
	{/if}

	<!-- друг and подруга are both "friend": the page that says when to use which -->
	{#if data.answers.length}
		<p class="compare">
			{m.answers.compare}
			{#each data.answers as id, i (id)}{#if i}{', '}{/if}<a href={linkTo(answerPath(id))}>{m.answers.title(englishOf(id))}</a>{/each}
		</p>
	{/if}

	{#each data.entries as entry (entry.id)}
		{@const { tables, other } = formTables(entry.pos, entry.forms, entry.word)}
		{@const playLabel = entry.audio_url ? m.word.playRecording : m.word.playVoice}
		<!-- What each form's stress is compared with. Not for pronouns: мене́ is
		     another word than я, not я with its stress moved. -->
		{@const base = entry.pos === 'pron' ? '' : entry.headword}
		{@const shift = stressShift(base, entry.forms.map((f) => f.form))}
		{@const own = ownForms(entry)}
		<!-- The grammar line keeps the forms a learner needs beside the headword
		     (the aspect partner взя́ти); the case forms are in the table and the
		     words made from it are with the related words -->
		{@const lineForms = entry.head_forms.filter((f) => headFormPlace(f.tags, tables.length > 0) === 'line')}
		{@const fromHead = relatedRows(entry, tables.length > 0)}
		<!-- Derived words and words of the same root are shown for the entry as a
		     whole, whichever meaning Wiktionary lists them under -->
		<!-- A phrase is neither: мати на увазі stands under Phrases, with its meaning -->
		{@const derived = entry.relations.filter((x) => x.kind === 'derived' && !x.word.includes(' '))}
		{@const sameRoot = entry.relations.filter((x) => x.kind === 'related' && !x.word.includes(' '))}
		{@const phrases = phrasesOf(entry.relations)}
		{@const first = entry.senses.slice(0, FIRST_MEANINGS)}
		{@const rest = entry.senses.slice(FIRST_MEANINGS)}
		{@const spelt = settings.roman === 'on' ? headwordLatin(entry.headword) : null}
		{@const pronounced = spelt || (settings.ipa === 'on' && entry.ipa)}
		<!-- Which entry a suggested correction is about, while its pencil is pressed -->
		{@const at = suggesting === entry.id ? { word: entry.word, pos: entry.pos, headword: entry.headword } : null}
		<article id="entry-{entry.id}" class="ui-card">
			<header>
				<!-- How common the word is, first: it says how much the rest is worth learning now -->
				<!-- An entry from translation tables is never counted, so "Rare" would be a guess -->
				{#if !isThin(entry.source)}
					<div class="rank">
						<FrequencyMeter rank={entry.freq_rank} showTier />
					</div>
				{/if}
				<div class="title">
					<SuggestEdit
						place={at && { ...at, target: 'headword' }}
						label={m.suggest.part.headword}
						current={entry.headword}
						block
					>
						<Headword text={entry.headword} size="lg" tag="h1" />
					</SuggestEdit>
					<!-- A slur or a highly offensive word (data/marked-offensive.tsv), said before anything else -->
					{#if entry.offensive}<span class="ui-badge offensive">{m.word.offensive}</span>{/if}
					<div class="actions">
						<Tip label={playLabel}>
							{#snippet trigger(props)}
								<button
									{...mergeProps(props, { onclick: () => play(entry) })}
									type="button"
									class="ui-icon-btn play"
									aria-label={m.card.play}
								>
									<Icon name="speaker" size={22} />
								</button>
							{/snippet}
						</Tip>
						<!-- Only beside a person's recording: the computer voice is no model to copy -->
						{#if entry.audio_url}
							<Tip label={m.record.toggle}>
								{#snippet trigger(props)}
									<button
										{...mergeProps(props, { onclick: () => (recording = recording === entry.id ? null : entry.id) })}
										type="button"
										class="ui-icon-btn"
										aria-expanded={recording === entry.id}
										aria-label={m.record.toggle}
									>
										<Icon name="mic" size={21} />
									</button>
								{/snippet}
							</Tip>
						{/if}
						<SaveButton
							word={entry.word}
							headword={entry.headword}
							meaning={meaningKey(entry, entry.senses[0]?.gloss)}
							others={data.entries.flatMap((other) =>
								other === entry ? [] : other.senses.flatMap((sense) => meaningKey(other, sense.gloss) ?? []))}
							size={21}
						>
							<!-- стан has five entries on one page: a shared link opens at this one -->
							<ShareButton
								path={wordPath(entry.word) + (data.entries.length > 1 ? `#entry-${entry.id}` : '')}
								headword={entry.headword}
								size={21}
							/>
							<Tip label={m.suggest.toggle}>
								{#snippet trigger(props)}
									<button
										{...mergeProps(props, { onclick: () => (suggesting = suggesting === entry.id ? null : entry.id) })}
										type="button"
										class="ui-icon-btn"
										aria-pressed={suggesting === entry.id}
										aria-label={m.suggest.toggle}
									>
										<Icon name="pencil" size={21} />
									</button>
								{/snippet}
							</Tip>
						</SaveButton>
					</div>
				</div>
				<!-- Latin letters and the phonetic alphabet, each as the settings ask -->
				{#if pronounced}
					<p class="pron">
						{#if spelt}<span class="roman">{spelt}</span>{/if}
						{#if settings.ipa === 'on' && entry.ipa}<span class="ipa">{entry.ipa}</span>{/if}
					</p>
				{/if}
				{#if entry.audio_url && recording === entry.id}
					<RecordCompare headword={entry.headword} url={entry.audio_url} />
				{/if}
				<div class="grammar">
					<Grammar pos={entry.pos} tags={entry.tags} headForms={lineForms} takes={takesOf(entry)} />
				</div>
				{#if entry.offensive}<p class="offensive-note">{m.word.offensiveNote}</p>{/if}
				<!-- What the dotted outlines are for, said once the pencil is pressed -->
				{#if at}<p class="suggest-how" role="status">{m.suggest.how}</p>{/if}
			</header>

			<div class="columns" class:single={!hasSide(entry)}>
				<div class="main">
					<section>
						<h2 class="ui-label">{m.word.meanings}</h2>
						{#if entry.source === FROM_TRANSLATIONS}<p class="thin">{m.word.fromTranslations}</p>
						{:else if entry.source === FROM_UK_WIKTIONARY}<p class="thin">{m.word.fromUkWiktionary}</p>{/if}
						{#snippet senseItem(sense: Sense, big: boolean)}
							{@const [gloss, note] = big ? splitGloss(sense.gloss) : [sense.gloss, null]}
							{@const remarks = remarkTags(sense.tags, entry.offensive)}
							<li>
								<p class:big>
									<!-- A remark that is a grammar word can be pressed for its note -->
									{#if remarks.length}
										<i class="tag">({#each remarks as tag, i (i)}{@const term = termOf(tag)}{#if i}{', '}{/if}{#if term}<Term id={term} />{:else}{tagLabel(m, settings.lang, tag)}{/if}{/each})</i>
									{/if}
									<SuggestEdit
										place={at && { ...at, target: 'meaning', sense_n: sense.n }}
										label={m.suggest.part.meaning(sense.n)}
										current={sense.gloss}
									>
										<span lang="en"><Mixed text={gloss} lang="en" /></span>
									</SuggestEdit>
								</p>
								{#if note}<p class="note" lang="en"><Mixed text={note} lang="en" /></p>{/if}
								{#if sense.base}
									<p class="base">
										<a href={linkTo(wordPath(sense.base.word))} lang="uk"><Stressed text={sense.base.headword} /></a>:
										<span lang="en"><Mixed text={sense.base.meaning} lang="en" /></span>
									</p>
								{/if}
								{#if sense.examples.length}
									<ul class="quotes">
										{#each sense.examples as ex, i (i)}
											<li>
												<SuggestEdit
													place={at && { ...at, target: 'quote', sense_n: sense.n }}
													label={m.suggest.part.quote}
													current={ex.text}
													currentEn={ex.english}
													block
												>
													<Sentence text={ex.text} {own} />
													{#if ex.english}<Translation text={ex.english} />{/if}
												</SuggestEdit>
											</li>
										{/each}
									</ul>
								{/if}
								<RelatedWords label={m.word.synonyms} words={named(entry, 'synonym', sense.n)} />
								<RelatedWords label={m.word.antonyms} words={named(entry, 'antonym', sense.n)} />
							</li>
						{/snippet}
						<ol class="ui-senses senses">
							{#each first as sense (sense.n)}{@render senseItem(sense, true)}{/each}
						</ol>
						<!-- брати has 25 meanings: the rest wait behind a row, numbered on from the first -->
						{#if rest.length}
							<details class="more">
								<summary>
									{m.word.moreMeanings(rest.length)}
									<span class="chevron"><Icon name="chevron-right" size={16} /></span>
								</summary>
								<ol class="ui-senses senses" style="counter-reset: sense {FIRST_MEANINGS}">
									{#each rest as sense (sense.n)}{@render senseItem(sense, false)}{/each}
								</ol>
							</details>
						{/if}
						<!-- Those Wiktionary gives for the word, not for one of its meanings -->
						{#if named(entry, 'synonym', null).length || named(entry, 'antonym', null).length}
							<div class="whole">
								<RelatedWords label={m.word.synonyms} words={named(entry, 'synonym', null)} />
								<RelatedWords label={m.word.antonyms} words={named(entry, 'antonym', null)} />
							</div>
						{/if}
					</section>

					{#if entry.examples.length}
						<section>
							<h2 class="ui-label">{m.word.examples}</h2>
							<ul class="sentences">
								{#each entry.examples as ex (ex.uk)}
									<li>
										<SuggestEdit
											place={at && { ...at, target: 'example', tatoeba_id: ex.tatoeba_id }}
											label={m.suggest.part.example}
											current={ex.uk}
											currentEn={ex.en}
											block
										>
											<Sentence text={ex.uk} {own} />
											<Translation text={ex.en} />
										</SuggestEdit>
										<span class="credit-line">
											<!-- 0: written for Nebokrai (data/own-examples.tsv), for a word Tatoeba has nothing for -->
											{#if ex.tatoeba_id}
												<a class="credit" href="https://tatoeba.org/sentences/show/{ex.tatoeba_id}">
													Tatoeba #{ex.tatoeba_id}{#if ex.adapted && !ex.original}, {m.word.adapted}{/if}
												</a>
											{:else}
												<a class="credit" href={linkTo('/sources')}>{m.word.ownEntry}</a>
											{/if}
											{#if ex.original}<EditedNote original={ex.original} fixed={ex.uk} />{/if}
										</span>
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if phrases.told.length || phrases.named.length}
						<section>
							<h2 class="ui-label">{m.word.phrases}</h2>
							<PhraseList told={phrases.told} named={phrases.named} />
						</section>
					{/if}

					<!-- Adjectives and diminutives first, then the longer lists -->
					{#if fromHead.length || derived.length || sameRoot.length}
						<section>
							<h2 class="ui-label">{m.word.family}</h2>
							{#each fromHead as row (row.label)}
								<RelatedWords label={row.label} term={row.term} words={row.words} />
							{/each}
							<RelatedWords label={m.word.derived} term="derived" words={derived} limit={24} />
							<RelatedWords label={m.word.sameRoot} term="same-root" words={sameRoot} limit={24} />
						</section>
					{/if}
				</div>

				{#if hasSide(entry)}
					<div class="side">
						{#if tables.length || other.length}
							<section>
								<h2 class="ui-label">{entry.pos === 'verb' ? m.word.conjugation : m.word.forms}</h2>
								{#if tables.length}<FormTables {tables} headword={base} word={entry.headword} suggest={at} />{/if}
								{#if other.length}
									<dl class="other">
										{#each other as group, i (i)}
											{@const label = otherFormLabel(group.tags)}
											{@const text = formName(m, settings.lang, label.key && m.grammar.otherForms[label.key], label.extra)}
											<div>
												<dt>{#if label.term}<Term id={label.term}>{text}</Term>{:else}{text}{/if}</dt>
												<dd lang="uk">
													<!-- {', '}: Svelte drops a space at the end of a block, and the forms ran together -->
													{#each group.forms as form, i}{@const tags = entry.forms.find((f) => f.form === form)?.tags ?? []}{#if i}{', '}{/if}<SuggestEdit
													place={at && { ...at, target: 'form', form_tags: tags }}
													label={m.suggest.part.form(tags.join(', '))}
													current={form}
												><Stressed text={form} moved={stressMoved(base, form)} /></SuggestEdit>{/each}
												</dd>
											</div>
										{/each}
									</dl>
								{/if}
								{#if shift === 'moves'}
									<p class="shift">{m.word.stressMoves} <b lang="uk"><Stressed text={entry.headword} /></b>.</p>
								{:else if shift === 'stays'}
									<p class="shift">{m.word.stressStays}</p>
								{/if}
								<p class="guide">
									<a href={linkTo(`/grammar#${entry.pos === 'verb' ? 'verbs' : 'cases'}`)}>{m.grammar.explained}</a>
									{#if entry.pos === 'verb'}{' · '}<a href={linkTo(introPath(PRESENT_TENSE))}>{m.grammar.presentExplained}</a>{/if}
									{#if entry.pos === 'num'}{' · '}<a href={linkTo(introPath('numbers'))}>{m.grammar.numbersExplained}</a>{/if}
								</p>
							</section>
						{/if}

						<!-- Closed, with its opening words beside the name -->
						{#if entry.etymology}
							<details class="etymology">
								<summary>
									<h2 class="ui-label">{m.word.etymology}</h2>
									<span class="hint">{etymologyHint(withoutTree(entry.etymology, entry.word))}</span>
									<span class="chevron"><Icon name="chevron-right" size={16} /></span>
								</summary>
								<p>{withoutTree(entry.etymology, entry.word)}</p>
							</details>
						{/if}
					</div>
				{/if}
			</div>

			<footer>
				<span>
					{#if entry.source === 'nebokrai'}
						<a href={linkTo('/sources')}>{m.word.ownEntry}</a>
					{:else if entry.source === FROM_TRANSLATIONS}
						{m.word.from} <a href={wiktionaryMentions(entry.word)}>{m.word.wiktionaryTables}</a>
					{:else if entry.source === FROM_UK_WIKTIONARY}
						{m.word.from} <a href={ukWiktionary(entry.word)}>{m.word.ukWiktionary}</a>
					{:else}
						{m.word.from} <a href={wiktionary(entry.word)}>{m.word.wiktionary}</a>
					{/if}
					(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>)
					{#if entry.source === 'nebokrai' && entry.tags.includes(UNCHECKED)}
						· {m.word.unchecked}
					{/if}
					{#if entry.audio_url}
						· <a href={commonsPage(entry.audio_url)}>{m.word.recording}</a>
					{/if}
					{#if data.borrowed.includes(entry.id)}
						· {m.word.tableFrom} <a href={VESUM_SITE}>{m.word.vesum}</a>
						(<a href={VESUM_LICENCE}>CC BY-NC-SA 4.0</a>)
					{/if}
				</span>
				<a href={linkTo(`/report?entry=${entry.id}`)}>{m.word.report}</a>
			</footer>
		</article>
	{/each}

	{#each data.vesum as word, i (i)}
		{@const { tables, other } = formTables(word.pos, word.forms, word.word)}
		{@const also = (word.use ?? []).filter((u) => u.word.replace(/́/g, '') !== word.word)}
		<article class="ui-card vesum">
			<header>
				<div class="title">
					<Headword text={word.word} size="lg" tag="h1" />
				</div>
				<div class="grammar">
					<Grammar pos={word.pos} tags={word.tags} headForms={[]} />
				</div>
			</header>

			<div class="band">
				<p>
					{#if word.kind}{m.card.kind[word.kind]}{:else}{m.word.noMeaning}{/if}
					{#if also.length}
						{m.word.sayInstead}
						{#each also as u, j (u.word)}{#if j}{', '}{/if}{#if u.has_entry}<a lang="uk" href={linkTo(wordPath(u.word.replace(/́/g, '')))}><Stressed text={u.word} /></a>{:else}<span lang="uk"><Stressed text={u.word} /></span>{/if}{/each}
					{/if}
				</p>
				{#if askable(word)}<AddWord word={word.word} label={m.addWord.addMeaning} />{/if}
				<!-- A word listed with nothing said of it looks like a fault. The
				     reason is a paragraph, so it waits behind a button -->
				{#if !word.kind}
					<button
						type="button"
						class="ui-chip why"
						aria-expanded={whyOpen === i}
						aria-controls="why-no-meaning-{i}"
						onclick={() => (whyOpen = whyOpen === i ? null : i)}
					>
						{m.word.whyNoMeaning}
					</button>
					<p class="why-text" id="why-no-meaning-{i}" hidden={whyOpen !== i}>
						{m.word.whyNoMeaningText}
						{#if askable(word)}{m.word.whyNoMeaningAdd}{/if}
					</p>
				{/if}
			</div>

			{#if tables.length || other.length}
				<section class="vesum-forms">
					<h2 class="ui-label">{word.pos === 'verb' ? m.word.conjugation : m.word.forms}</h2>
					{#if tables.length}<FormTables {tables} headword={word.word} suggest={null} />{/if}
					{#if other.length}
						<dl class="other">
							{#each other as group, j (j)}
								{@const label = otherFormLabel(group.tags)}
								{@const text = formName(m, settings.lang, label.key && m.grammar.otherForms[label.key], label.extra)}
								<div>
									<dt>{#if label.term}<Term id={label.term}>{text}</Term>{:else}{text}{/if}</dt>
									<dd lang="uk">{group.forms.join(', ')}</dd>
								</div>
							{/each}
						</dl>
					{/if}
					<p class="guide">
						<a href={linkTo(`/grammar#${word.pos === 'verb' ? 'verbs' : 'cases'}`)}>{m.grammar.explained}</a>
						{#if word.pos === 'verb'}{' · '}<a href={linkTo(introPath(PRESENT_TENSE))}>{m.grammar.presentExplained}</a>{/if}
					</p>
				</section>
			{/if}

			<footer>
				<span>
					{m.word.from} <a href={VESUM_SITE}>{m.word.vesum}</a>
					(<a href={VESUM_LICENCE}>CC BY-NC-SA 4.0</a>)
				</span>
				<a href={linkTo('/report')}>{m.word.report}</a>
			</footer>
		</article>
	{/each}
</div>

<style>
	p {
		margin: 0;
	}

	.compare {
		margin-bottom: 0.75rem;
		font-size: var(--text-sm);
	}

	.compare a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	/* One row; on a narrow phone the lists go under "Back to search" */
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: 1rem;
		margin: 0.5rem 0;
	}

	.lists,
	.trail {
		display: flex;
		align-items: center;
	}

	.lists {
		flex-wrap: wrap;
		column-gap: 1.25rem;
	}

	.trail {
		gap: 0.4rem;
	}

	.step {
		display: inline-flex;
		color: var(--on-page);
	}

	/* The padding makes the links 40px tap targets */
	.lists a,
	.back a {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.6rem 0.75rem 0.6rem 0;
		color: var(--on-page);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.lists a {
		padding-right: 0;
		min-width: 1.5rem;
	}

	.lists a:hover,
	.back a:hover {
		color: var(--ink);
	}

	/* Stands on the page, above the list of entries */
	.apart {
		margin-bottom: 0.5rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	/* As .apart: on the page, before the first entry */
	.alikes {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 1rem;
		margin-bottom: 0.7rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.alikes > p > a {
		display: inline-block;
		padding-block: 0.15rem;
		color: var(--on-page);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* The entries of this spelling, as links that wrap onto more lines */
	.entries {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 0.9rem;
	}

	.entries a {
		display: flex;
		align-items: baseline;
		gap: 0.45rem;
		max-width: 16rem;
		padding: 0.4rem 0.75rem 0.4rem 0.5rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--panel);
		font-size: var(--text-sm);
	}

	.entries a:hover {
		border-color: var(--border-strong);
	}

	.entries .n {
		font-weight: 700;
	}

	/* The gloss gives way, never the word: Firefox put the hyphen of the ending
	   -іти on one line and the rest of it on the next */
	.entries b {
		white-space: nowrap;
	}

	.entries .gloss {
		overflow: hidden;
		color: var(--muted);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	article {
		margin-bottom: 1.25rem;
		padding: 1.5rem 1.75rem 1.1rem;
		line-height: 1.5;
	}

	article a,
	.entries a:focus-visible {
		text-underline-offset: 3px;
	}

	section a,
	footer a {
		color: var(--accent);
		text-decoration: underline;
	}

	.rank {
		margin-bottom: 0.35rem;
		font-size: var(--text-sm);
	}

	/* The word and its buttons on one line. A long word on a phone has the
	   line to itself and the buttons go under it: beside them it was left a
	   third of the line and broke in three (кавале / рійськи / й). The
	   headword takes its size from this box's width (Headword.svelte). */
	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
		container-type: inline-size;
	}

	.grammar {
		margin-top: 0.6rem;
	}

	/* A slur or a highly offensive word: the badge in the stress red, which
	   passes 4.5:1 on the card in every theme, and a plain note between rules */
	.ui-badge.offensive {
		border: 1px solid var(--stress);
		background: none;
		color: var(--stress);
	}

	.offensive-note {
		margin-top: 1rem;
		padding: 0.75rem 0;
		border-block: 1px solid var(--border-strong);
		font-size: var(--text-sm);
	}

	.actions {
		display: flex;
		/* Its buttons go to a second line where text set large leaves no room for five */
		flex: 0 1 auto;
		flex-wrap: wrap;
		gap: 0.1rem;
	}

	.play {
		color: var(--play);
	}

	/* Shown while the pencil is pressed: what the dotted outlines are for */
	.suggest-how {
		margin-top: 0.6rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.pron {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 1rem;
		margin-top: 0.15rem;
		color: var(--ink-2);
		font-size: var(--text-lg);
	}

	.ipa {
		color: var(--muted);
		font-family: var(--font-ipa);
	}

	/* What the reader comes for on the left; the tables and the etymology on the right */
	.columns {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 4fr);
		align-items: start;
		gap: 0 2rem;
	}

	.columns.single {
		grid-template-columns: minmax(0, 1fr);
	}

	.side {
		padding-left: 2rem;
		border-left: 1px solid var(--border);
	}

	@media (max-width: 860px) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}

		.side {
			padding-left: 0;
			border-left: 0;
		}
	}

	section,
	.etymology {
		margin-top: 1.6rem;
	}

	h2 {
		margin-bottom: 0.75rem;
	}

	/* A section's name stands alone, with no rule running beside it; rules are
	   kept for between the items (sentences, table rows) */
	h2.ui-label::after {
		display: none;
	}

	.senses {
		font-size: var(--text-lg);
	}

	/* Where the meanings of an entry made from translation tables come from */
	.thin {
		margin-bottom: 0.6rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* 1. 2. 3., quieter than the meanings they count */
	.senses > li::before {
		content: counter(sense) '.';
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		line-height: 1.9;
	}

	/* The first meanings, in the text font a size up: they are what the page is for */
	.big {
		color: var(--ink);
		font-size: var(--text-xl);
		line-height: 1.3;
	}

	/* A usage note split off a meaning (splitGloss) */
	/* The word a participle is made from, with what that means */
	.base {
		margin: 0.2rem 0 0;
	}

	.note {
		margin-top: 0.3rem;
		color: var(--ink-2);
		font-size: 1rem;
	}

	/* "22 more meanings", and the rows that open like it */
	details > summary {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		list-style: none;
		cursor: pointer;
	}

	details > summary::-webkit-details-marker {
		display: none;
	}

	.chevron {
		display: inline-flex;
		color: var(--muted);
		transform: rotate(90deg);
		transition: transform var(--duration);
	}

	details[open] > summary .chevron {
		transform: rotate(-90deg);
	}

	.more {
		margin-top: 0.75rem;
	}

	.more > summary {
		display: inline-flex;
		gap: 0.3rem;
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.more > summary .chevron {
		color: inherit;
	}

	.more > ol {
		margin-top: 0.75rem;
	}

	.etymology > summary h2 {
		flex: 1;
		margin: 0;
	}

	.etymology .hint {
		overflow: hidden;
		color: var(--muted);
		font-size: var(--text-sm);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.etymology > p {
		margin-top: 0.75rem;
		white-space: pre-line;
	}

	/* Synonyms and antonyms of the word as a whole, under its meanings and in
	   line with their text, past the numerals */
	.whole {
		margin: 0.9rem 0 0 1.75rem;
		padding-top: 0.6rem;
		border-top: 1px dashed var(--border);
	}

	/* A remark on a meaning, as a dictionary sets it: (figurative) skyline */
	.tag {
		color: var(--muted);
		font-size: 1rem;
		font-style: italic;
	}

	.quotes,
	.sentences {
		margin: 0.3rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 1rem;
	}

	.quotes li {
		padding-left: 0.75rem;
		border-left: 2px solid var(--border-strong);
	}

	.quotes li + li {
		margin-top: 0.3rem;
	}

	/* Ruled off from one another and nothing more: the entry is the card, and
	   a box of its own around the sentences made a card inside a card. */
	.sentences {
		margin: 0;
	}

	.sentences li {
		padding: 0.6rem 0;
	}

	.sentences li:first-child {
		padding-top: 0;
	}

	.sentences li:last-child {
		padding-bottom: 0;
	}

	.sentences li + li {
		border-top: 1px solid var(--border);
	}

	section a.credit {
		padding-block: 0.25rem;
		color: var(--muted);
		font-size: var(--text-xs);
	}

	/* The credit, and the "edited" badge after it when Nebokrai corrected the sentence */
	.credit-line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.other {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
		gap: 0.4rem 1.5rem;
		margin: 0.9rem 0 0;
	}

	.other dt {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.other dd {
		margin: 0;
		font-family: var(--font-headword);
	}

	/* What the underlines in the tables mean */
	.shift {
		margin-top: 0.6rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shift b {
		color: var(--ink-2);
	}

	.guide {
		margin-top: 0.75rem;
		font-size: var(--text-sm);
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.3rem 1.5rem;
		margin-top: 1.6rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
		color: var(--muted);
		font-size: var(--text-sm);
	}

	@media (max-width: 600px) {
		article {
			padding: 1.1rem 1rem 0.9rem;
		}
	}

	/* A word only VESUM knows: what it lacks, once, quietly, between the
	   grammar line and the table (option A, 2026-11-18) */
	/* The whole width of the band, under what is beside the button */
	.why-text {
		flex: 0 0 100%;
		box-sizing: border-box;
		/* A line of its own, and no longer than reads well */
		padding-right: max(0px, calc(100% - 44rem));
		margin: 0;
		line-height: 1.5;
	}

	.band {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--gap-inline);
		margin: var(--gap-stack) 0;
		padding: var(--gap-stack) var(--gap-block);
		border-radius: var(--radius-md);
		background: var(--surface-2);
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.band p {
		flex: 1 1 20rem;
	}

	/* The table has the card to itself: there is no column of meanings beside it */
	.vesum-forms {
		margin-top: var(--gap-block);
	}
</style>
