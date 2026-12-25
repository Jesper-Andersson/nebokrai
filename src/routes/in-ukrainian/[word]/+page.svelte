<!-- What an English word is in Ukrainian (/in-ukrainian/friend), for someone
     who asked a search engine: the answer in a sentence, then each word with
     when to use it, how it sounds and a sentence, then what trips learners up.

       “Friend” in Ukrainian
       A friend is друг if it is a man and по́друга if it is a woman…
       друг   druh   (play) (save)
       a man or boy, a close friend
         Я отримав лист від друга.
         I got a letter from a friend.

     The English of a sentence is always in the open here: a first visitor
     came to understand, not to be asked. The texts are in
     in-ukrainian/answers.ts, and only this page's is sent. -->
<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import { ANSWER_MEANINGS } from '#lib/chosen-meanings.ts';
	import SaveButton from '#lib/SaveButton.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { AnswerWord } from '#lib/in-ukrainian/answers.ts';
	import { ANSWERS_PATH, answerPath, isAnswer, termOf } from '#lib/in-ukrainian/list.ts';
	import { bare } from '#lib/in-ukrainian/words.ts';
	import { latin } from '#lib/latin.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { answerTitle } from '#lib/word-seo.ts';
	import { useSettings } from '#lib/settings.ts';
	import { play } from '#lib/speak.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { silence } from '#lib/turn.ts';

	let { data } = $props();

	const settings = useSettings();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));
	let term = $derived(termOf(data.id));

	const known = (word: AnswerWord) => bare(word.text) in data.sounds;
	const tellSilent = useTellSilent();
	beforeNavigate(silence);
	function hear(word: AnswerWord) {
		const unduck = radio.duck();
		play(bare(word.text), data.sounds[bare(word.text)], (how) => {
			unduck();
			tellSilent(how);
		});
	}
	const lead = $derived(data.answer.lead[settings.lang].replaceAll('\u0301', ''));

	const PAGES = $derived({
		'/phrases': m.pageTitle.phrases, '/phrases/thanks': m.phrases.group.thanks, '/phrases/family': m.phrases.group.family,
		'/phrases/meeting': m.phrases.group.meeting, '/your-name': m.pageTitle['your-name'],
		'/dialogues': m.pageTitle.dialogues, '/grammar/motion': m.answers.motion,
		'/phrases/out-and-about': m.phrases.group['out-and-about'], '/topics/cooking': m.topics.name.cooking, '/topics/family': m.topics.name.family,
		'/numbers/time': m.numbers.name.time, '/numbers/prices': m.numbers.name.prices
	});
</script>

<TextPage title={m.answers.title(term)} metaTitle={answerTitle(m, term, data.answer.words.slice(0, data.answer.titled).map((word) => word.text))} description={lead}>
	<p class="meta"><a href={linkTo(ANSWERS_PATH)}>{m.answers.listTitle}</a></p>
	<p class="lead"><Mixed text={data.answer.lead[settings.lang]} /></p>

	<ul class="words">
		{#each data.answer.words as word, i (word.text)}
			<li>
				<div class="head">
					<span id="answer-{i}"><Headword text={word.text} href={known(word) ? wordPath(bare(word.text)) : undefined} /></span>
					{#if settings.roman === 'on'}<span class="roman">{latin(word.text)}</span>{/if}
					<span class="actions">
						<button
							type="button"
							class="ui-icon-btn"
							aria-label={data.sounds[bare(word.text)] ? m.word.playRecording : m.word.playVoice}
							aria-describedby="answer-{i}"
							onclick={() => hear(word)}
						>
							<Icon name="speaker" size={20} />
						</button>
						{#if known(word)}<SaveButton word={bare(word.text)} headword={word.text} meaning={ANSWER_MEANINGS[data.id]?.[bare(word.text)]} size={20} />{/if}
					</span>
				</div>
				<p class="use"><Mixed text={word.use[settings.lang]} /></p>
				<div class="example">
					<Sentence text={word.example.uk} />
					<span class="en" lang="en">{word.example.en}</span>
					{#if word.example.tatoeba}
						<a class="credit" href="https://tatoeba.org/sentences/show/{word.example.tatoeba}">Tatoeba #{word.example.tatoeba}</a>
					{/if}
				</div>
			</li>
		{/each}
	</ul>

	<h2>{m.answers.notes}</h2>
	{#each data.answer.notes as note (note.en)}<p><Mixed text={note[settings.lang]} /></p>{/each}

	<h2>{m.intro.seeAlso}</h2>
	<ul class="see">
		{#each data.answer.see as to (to)}
			<li>{#if isAnswer(to)}<a href={linkTo(answerPath(to))}>{m.answers.title(termOf(to))}</a>{:else}<a href={linkTo(to)}>{PAGES[to]}</a>{/if}</li>
		{/each}
		<li><a href={linkTo(ANSWERS_PATH)}>{m.answers.all}</a></li>
	</ul>

	<p class="foot"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
</TextPage>

<FeatureList end="prose" />

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Under the title, as on the grammar's pages */
	.meta {
		margin-top: -0.25rem;
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.words {
		margin-top: 1rem;
	}

	.words li {
		padding: 0.9rem 0;
		border-top: 1px solid var(--border);
	}

	/* The link is a headword, as in every list of words: no underline until pointed at */
	.head :global(a.headword:not(:hover)) {
		text-decoration: none;
	}

	.head :global(a.headword) {
		color: var(--ink);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.7rem;
	}

	.roman {
		color: var(--muted);
		font-family: var(--font-text);
	}

	.actions {
		display: flex;
		margin-left: auto;
	}

	.words .use {
		margin: 0.1rem 0 0.5rem;
		font-family: var(--font-text);
	}

	.example {
		padding-left: 0.9rem;
		border-left: 2px solid var(--border-strong);
		font-family: var(--font-reading);
	}

	.en {
		display: block;
		color: var(--ink-2);
	}

	.example .credit,
	.foot {
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-xs);
	}

	.foot {
		margin-top: 1.5rem;
		font-size: var(--text-sm);
	}

	.see li {
		padding-block: 0.2rem;
	}
</style>
