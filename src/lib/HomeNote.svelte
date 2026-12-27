<!-- What a word from home is (home/notes.ts), in one line, under a search for
     кобіта or over its page:

       кобіта “woman” is heard mostly in some regions. Across Ukraine: жі́нка. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Stressed from '#lib/Stressed.svelte';
	import type { HomeNote } from '#lib/home/notes.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { unstressed } from '#lib/stress.ts';

	let { note }: { note: HomeNote } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<span><b lang="uk">{note.word}</b> <span lang="en">{m.alike.quoted(note.means)}</span>{m.fromHome.is[note.kind]}
	{m.fromHome.instead[note.kind]} <a lang="uk" href={linkTo(wordPath(unstressed(note.entry ?? note.say)))}><Stressed text={note.say} /></a>.</span>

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
