<!-- What a word means to those who know Russian or Polish (alike/notes.ts), in
     one line, under a search for город or over the page of горо́д:

       In Russian, город means “city”. In Ukrainian that is мі́сто. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Stressed from '#lib/Stressed.svelte';
	import type { AlikeNote } from '#lib/alike/notes.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { unstressed } from '#lib/stress.ts';

	let { note }: { note: AlikeNote } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<span class="alike">{m.alike.inLang[note.lang]} <b lang={note.lang}>{note.word}</b>
	{note.also ? m.alike.alsoMeans : m.alike.means} <span lang="en">{m.alike.quoted(note.means)}</span>.
	{m.alike.say} <a lang="uk" href={linkTo(wordPath(unstressed(note.say)))}><Stressed text={note.say} /></a>.</span>

<style>
	b,
	a {
		font-family: var(--font-headword);
		font-weight: 800;
	}

	a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (hover: hover) {
		a:hover {
			color: var(--link-hover);
		}
	}
</style>
