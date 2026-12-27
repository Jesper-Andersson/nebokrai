<!-- A first name searched for (name/note.ts), in one line:

       As a first name, Jesper is Є́спер in Ukrainian. How to greet someone by name -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { NameNote } from '#lib/name/note.ts';
	import { useSettings } from '#lib/settings.ts';

	let { note }: { note: NameNote } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<span>{m.nameNote.before} <b>{note.name}</b> {m.nameNote.is}
	{#each note.uk as name, i (name)}{i ? m.nameNote.or : ''}<b lang="uk"><Stressed text={name} /></b>{/each}{m.nameNote.after}
	<a href={linkTo('/your-name')}>{m.nameNote.greet}</a></span>

<style>
	b {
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
