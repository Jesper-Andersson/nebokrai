<!-- THROWAWAY DRAFT for screenshots: three versions, ?v=a|b|c -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { linkTo } from '#lib/link.ts';
	let { v, look = 'x' }: { v: string; look?: string } = $props();
	type L = [name: string, href: string, about: string, keys?: string, note?: string];
	const GROUPS: { id: string; name: string; mark: any; links: L[] }[] = [
		{ id: 'words', name: 'Words', mark: 'cards', links: [
			['Flashcards', '/review', 'Words come back just before you forget them', 'cards vocabulary memorise', '24 due'],
			['Words by topic', '/topics', 'Ten useful words each for food, travel, work and more', 'vocabulary family home weather'],
			['Numbers, dates and time', '/numbers', 'Hear a number, a date or a price and type it', 'listening listen count days months clock prices'],
			['Look-alike words', '/look-alikes', 'For Russian or Polish speakers: words that mislead', 'false friends']] },
		{ id: 'speaking', name: 'Speaking', mark: 'speaker', links: [
			['First phrases', '/phrases', '48 things to say from day one, heard and said aloud', 'listening hello greetings'],
			['Dialogues', '/dialogues', 'Listen to a conversation, then say your own part', 'listening conversation cafe'],
			['Moving to Ukraine', '/moving-to-ukraine', 'Five situations from your first weeks there', 'listening taxi conversation']] },
		{ id: 'letters', name: 'Letters and sound', mark: null, links: [
			['Alphabet', '/alphabet', 'Learn to read the 33 letters, a few at a time', 'cyrillic cursive handwriting read'],
			['Word stress', '/stress', 'Find the vowel to stress, and see if you were right', 'pronunciation accent'],
			['Hear it, write it', '/spelling', 'Listen to a word and spell it', 'listening spelling dictation'],
			['If you grew up hearing it', '/from-home', 'You understand Ukrainian; practise reading and writing it', 'words from home heritage family spelling']] },
		{ id: 'grammar', name: 'Grammar', mark: 'table', links: [
			['Grammar lessons', '/practice', '44 short lessons: put the word in its right form', 'practice cases verbs endings tenses exercises'],
			['Build a sentence', '/build', 'Put words in order, then type the sentence yourself', 'word order writing'],
			['Level checks', '/check', 'A short mixed test for each stage of the path', 'test exam listening quiz']] },
		{ id: 'reading', name: 'Reading', mark: 'book', links: [
			['Stories', '/read', '39 short illustrated stories, most read aloud', 'listening listen audio books'],
			['Modern texts', '/modern-texts', 'Eight short texts by Ukrainians of today, for adults', 'articles news'],
			['Poems', '/poems', 'Ten classic poems, with English when you need it', 'poetry shevchenko'],
			['Your own text', '/read/your-text', 'Paste any Ukrainian text and press the words', 'paste news song message']] }
	];
	const LOOK: L[] = [
		['Grammar explained', '/grammar/points', 'Each rule on a page, with examples', 'explanations cases verbs endings tenses rules'],
		['Seven cases in tables', '/grammar/points', 'Every ending side by side, to print', 'cases endings nouns declension'],
		['Grammar terms', '/grammar', 'What “genitive” or “aspect” means', 'terms glossary cases'],
		['Common words', '/common-words', 'The 1,000 used most', 'frequency vocabulary list'],
		['Which word to use', '/in-ukrainian', 'Two words for “friend”: which one fits', 'how to say difference'],
		['Your name in Ukrainian', '/your-name', 'How it is written, and how to say hello to you', 'name spelling']
	];
	type T = [mark: any, ...L];
	const TOP: T[] = [
		['cards', 'Flashcards', '/review', 'Words come back just before you forget them', '', '24 due'],
		['list', 'Vocabulary', '/topics', 'Words by topic, numbers and dates, look-alike words'],
		['speaker', 'First phrases', '/phrases', '48 things to say from day one'],
		['message', 'Dialogues', '/dialogues', 'Everyday conversations, and five for moving to Ukraine'],
		[null, 'Alphabet', '/alphabet', 'Learn to read the 33 letters, a few at a time'],
		['mic', 'Sound and spelling', '/stress', 'Word stress, writing what you hear, and help if you grew up hearing it'],
		['table', 'Grammar lessons', '/practice', '44 short lessons: put the word in its right form'],
		['pencil', 'Build a sentence', '/build', 'Put words in order, then type the sentence yourself'],
		['target', 'Level checks', '/check', 'A short mixed test for each stage of the path'],
		['book', 'Reading', '/reading', 'Stories, modern texts, poems, or a text of your own'],
		['search', 'Look it up', '/grammar', 'Grammar explained, case tables, common words, your name']
	];
	const PICKS: [why: string, ...L][] = [
		['Go on with', 'Words by topic: At the café', '/topics/cafe', 'You practised this on Monday'],
		['Not tried yet', 'Dialogues', '/dialogues', 'Listen to a conversation, then say your own part'],
		['Not tried yet', 'Word stress', '/stress', 'Find the vowel to stress, and see if you were right']
	];
	let q = $state('');
	let all = $state(false);
	let open = $state<string | null>(null);
	const COUNT = GROUPS.reduce((n, g) => n + g.links.length, 0);
	const hit = (l: L, group = '') => `${l[0]} ${l[2]} ${l[3] ?? ''} ${group}`.toLowerCase().includes(q.trim().toLowerCase());
	let found = $derived(q.trim() ? [...GROUPS.flatMap((g) => g.links.filter((l) => hit(l, g.name))), ...LOOK.filter((l) => hit(l))] : null);
</script>

{#snippet item(l: L)}
	<li class="item"><a href={linkTo(l[1])}><span>{l[0]}</span></a>{#if l[4]}<span class="note">{l[4]}</span>{/if}<p>{l[2]}</p><i class="go"><Icon name="chevron-right" size={16} /></i></li>
{/snippet}
{#snippet mark(g: (typeof GROUPS)[number])}
	<span class="mark" aria-hidden="true">{#if g.mark}<Icon name={g.mark} size={18} />{:else}<span class="letters" lang="uk">АБВ</span>{/if}</span>
{/snippet}

<nav class={["ways", look]} aria-labelledby="all-features">
	<div class="head">
		<h2 id="all-features">Ways to practise</h2>
		{#if v !== 'foot'}<input class="ui-field" type="search" bind:value={q} placeholder="Find: cases, listening…" aria-label="Find a way to practise" />{/if}
	</div>
	{#if found}
		<div class="ui-card pad">
			<p class="count" role="status">{found.length} found</p>
			<ul class="grid">{#each found as l (l[0])}{@render item(l)}{/each}</ul>
		</div>
	{:else}
		{#if v !== 'foot'}<ul class="picks">
			{#each PICKS as [why, ...l] (l[0])}
				<li class="ui-card"><span class="why">{why}</span><a href={linkTo(l[1])}><span>{l[0]}</span></a><p>{l[2]}</p><i class="go"><Icon name="chevron-right" size={16} /></i></li>
			{/each}
		</ul>{/if}
		{#if v === 'a' || (v === 'b' && all)}
			<div class="ui-card pad">
				{#each GROUPS as g (g.id)}
					<section><h3>{@render mark(g)}{g.name}</h3><ul class="grid">{#each g.links as l (l[0])}{@render item(l)}{/each}</ul></section>
				{/each}
			</div>
		{/if}
		{#if v === 'a2' || v === 'foot'}
			<div class="ui-card pad"><ul class="grid top">{#each TOP as [mk, ...l] (l[0])}
				<li class="item"><span class="mark" aria-hidden="true">{#if mk}<Icon name={mk} size={20} />{:else}<span class="letters" lang="uk">АБВ</span>{/if}</span>
				<div><a href={linkTo(l[1])}>{l[0]}</a>{#if l[4]}<span class="note">{l[4]}</span>{/if}<p>{l[2]}</p></div><i class="go"><Icon name="chevron-right" size={16} /></i></li>{/each}</ul></div>
		{/if}
		{#if v === 'b'}
			<button class="ui-btn all" type="button" aria-expanded={all} onclick={() => (all = !all)}>{all ? 'Show fewer' : `See all ${COUNT} ways to practise`}</button>
		{/if}
		{#if v === 'c'}
			<div class="ui-card pad rows">
				{#each GROUPS as g (g.id)}
					<section>
						<button type="button" class="row" aria-expanded={open === g.id} onclick={() => (open = open === g.id ? null : g.id)}>
							{@render mark(g)}<span class="rt"><b>{g.name}</b>{#if open !== g.id}<span>{g.links.map((l) => l[0]).join(' · ')}</span>{/if}</span>
							<span class={['chev', { up: open === g.id }]}><Icon name="chevron-down" size={18} /></span>
						</button>
						{#if open === g.id}<ul class="grid in">{#each g.links as l (l[0])}{@render item(l)}{/each}</ul>{/if}
					</section>
				{/each}
			</div>
		{/if}
		{#if v !== 'a2' && v !== 'foot'}<section class="look">
			<h3>Look it up</h3>
			{#if v === 'a'}
				<ul class="grid">{#each LOOK as l (l[0])}{@render item(l)}{/each}</ul>
			{:else}
				<ul class="inline">{#each LOOK as l (l[0])}<li><a href={linkTo(l[1])}>{l[0]}<i class="go"><Icon name="chevron-right" size={14} /></i></a></li>{/each}</ul>
			{/if}
		</section>{/if}
	{/if}
</nav>

<style>
	.ways { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.9rem; container-type: inline-size; }
	ul, p, h2, h3 { margin: 0; padding: 0; list-style: none; }
	.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem 1rem; }
	.head .ui-field { width: 17rem; }
	h2 { color: var(--ink); font-family: var(--font-heading); font-size: 1.5rem; font-weight: 700; line-height: 1.15; }
	h3 { display: flex; align-items: center; gap: var(--gap-inline); color: var(--ink-2); font-size: var(--text-sm); font-weight: 600; }
	.pad { padding: 0.25rem 1.25rem; }
	.pad section { padding: 0.9rem 0 0.6rem; }
	.pad section + section { border-top: 1px solid var(--border); }
	.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 1.5rem; }
	.item { padding: 0.5rem 0; }
	a { color: var(--accent); font-weight: 700; text-decoration: underline; text-underline-offset: 0.2em; }
	.item p, .picks p { margin-top: 0.15rem; color: var(--ink-2); font-size: var(--text-sm); line-height: 1.4; }
	.note, .count { margin-left: 0.5rem; color: var(--ink-2); font-size: var(--text-sm); }
	.count { margin: 0.7rem 0 0.2rem; }
	.mark { display: grid; flex: none; place-items: center; width: 1.75rem; color: var(--ink-2); }
	.letters { font-family: var(--font-headword); font-size: 0.65rem; font-weight: 800; }
	.picks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }
	.picks li { padding: 0.8rem 1rem; }
	.why { display: block; margin-bottom: 0.2rem; color: var(--muted); font-size: var(--text-xs); }
	.top { padding: 0.5rem 0; }
	.top .item { display: flex; align-items: center; gap: 0.75rem; }
	.all { justify-self: start; }
	.look { padding-top: 0.4rem; }
	.look h3 { margin-bottom: 0.3rem; }
	.inline { display: flex; flex-wrap: wrap; gap: 0.3rem 1.25rem; }
	.inline li { padding: 0.25rem 0; }
	.inline a, .look .item a { font-weight: 600; }
	.rows section { padding: 0; }
	.row { display: flex; align-items: center; gap: 0.75rem; width: 100%; padding: 0.85rem 0; border: 0; background: none; color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
	.rt { display: grid; flex: 1; gap: 0.1rem; min-width: 0; }
	.rt span { color: var(--ink-2); font-size: var(--text-sm); line-height: 1.4; }
	.chev { color: var(--muted); display: grid; }
	.chev.up { transform: rotate(180deg); }
	.in { padding: 0 0 0.7rem 2.5rem; }
	/* New look: the name in the text's own colour, an arrow at the end, and the whole row to press */
	.go { display: none; color: var(--muted); }
	.x a { color: var(--ink); text-decoration: none; }
	.x .item, .x .picks li { position: relative; padding-right: 1.75rem; }
	.x .item a::after, .x .picks a::after { content: ''; position: absolute; inset: 0; }
	.x .item .go, .x .picks .go { position: absolute; top: 50%; right: 0.2rem; display: grid; transform: translateY(-50%); }
	.x .picks .go { right: 0.8rem; }
	.x .inline a { display: inline-flex; align-items: center; gap: 0.15rem; }
	.x .inline .go { display: grid; }
	.x .item:hover a, .x .picks li:hover a, .x .inline a:hover { color: var(--accent); }
	.x .item:hover .go, .x .picks li:hover .go { color: var(--accent); }
	@container (max-width: 34rem) {
		.head .ui-field { width: 100%; }
		.grid, .picks { grid-template-columns: minmax(0, 1fr); }
		.pad { padding: 0.2rem 0.9rem; }
		.picks { gap: 0.5rem; }
		.picks li { padding: 0.65rem 0.9rem; }
		.in { padding-left: 0; }
	}
</style>
