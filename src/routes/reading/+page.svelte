<!-- DRAFT for screenshots -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { coverOf } from '#lib/covers.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { AUTHORS, POEMS, POEM_IDS, poemPath } from '#lib/poems.ts';
	import { TEXTS, TEXT_IDS, textPath } from '#lib/modern-texts.ts';
	let { data } = $props();
	const m = messagesFor('en');
</script>
{#snippet head(name: string, href: string, about: string, all: string)}
	<div class="h"><div><h2>{name}</h2><p>{about}</p></div><a class="all" href={linkTo(href)}>{all} <Icon name="chevron-right" size={16} /></a></div>
{/snippet}
<div class="ui-page page">
	<header><h1 class="ui-title">Reading</h1><p>Read something in Ukrainian and press any word for its meaning.</p></header>
	<section>
		{@render head('Stories', '/read', 'Short and illustrated, in five levels. Most are read aloud.', `All ${data.texts.length}`)}
		<ul class="covers">{#each data.texts.slice(0, 4) as t (t.slug)}<li><a href={linkTo(`/read/${t.slug}`)}><img src={coverOf(t.slug)} alt="" width="400" height="300" /><b lang="uk"><Stressed text={t.title} /></b><small>{t.title_en}</small></a></li>{/each}</ul>
	</section>
	<div class="two">
		<section>
			{@render head('Modern texts', '/modern-texts', 'By Ukrainians of today, for adults.', `All ${TEXT_IDS.length}`)}
			<ul class="rows">{#each TEXT_IDS.slice(0, 3) as id (id)}<li><a href={linkTo(textPath(id))}><span><b lang="uk"><Stressed text={TEXTS[id].title} /></b><small>{m.modernTexts.about[id]}</small></span><Icon name="chevron-right" size={16} /></a></li>{/each}</ul>
		</section>
		<section>
			{@render head('Poems', '/poems', 'Classics, with English when you need it.', `All ${POEM_IDS.length}`)}
			<ul class="rows">{#each POEM_IDS.slice(0, 3) as id (id)}<li><a href={linkTo(poemPath(id))}><span><b lang="uk"><Stressed text={POEMS[id].title} /></b><small>{AUTHORS[POEMS[id].author].en}</small></span><Icon name="chevron-right" size={16} /></a></li>{/each}</ul>
		</section>
	</div>
	<a class="ui-card own" href={linkTo('/read/your-text')}><span><b>Your own text</b><small>Paste a news story, a song or a message, and press the words</small></span><Icon name="chevron-right" size={18} /></a>
</div>
<style>
	.page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; max-width: 60rem; padding-block: var(--page-top) 2rem; }
	p, ul, h2 { margin: 0; padding: 0; list-style: none; }
	header p { margin-top: 0.3rem; color: var(--on-page); }
	h2 { font-family: var(--font-heading); font-size: 1.3rem; }
	.h { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.7rem; }
	.h p, small { color: var(--ink-2); font-size: var(--text-sm); line-height: 1.4; }
	a { color: var(--ink); text-decoration: none; }
	.all { display: inline-flex; align-items: center; gap: 0.15rem; flex: none; font-weight: 700; }
	a :global(svg) { flex: none; color: var(--muted); }
	b { display: block; font-family: var(--font-headword); }
	small { display: block; }
	.covers { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
	img { display: block; width: 100%; height: auto; margin-bottom: 0.4rem; border-radius: var(--radius-md); aspect-ratio: 4/3; object-fit: cover; }
	.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.75rem 2.5rem; }
	.rows li { border-top: 1px solid var(--border); }
	.rows a, .own { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.6rem 0; }
	.own { padding: 0.9rem 1rem; }
	.own b { font-family: inherit; }
	@media (max-width: 640px) { .page { gap: 1.5rem; padding-top: 1rem; } .covers { grid-template-columns: repeat(2, minmax(0, 1fr)); } .two { grid-template-columns: minmax(0, 1fr); } }
</style>
