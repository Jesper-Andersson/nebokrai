<!-- The seven cases, each by its name and the question it answers, leading to
     its page (routes/grammar/cases/[case]). In the order of a declension
     table, as every word's page has them. `current` marks the page being read. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { CASES, HINTS, casePath, type CaseId } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	let { current }: { current?: CaseId } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<ul>
	{#each CASES as id (id)}
		<li>
			<a href={linkTo(casePath(id))} class={{ here: id === current }} aria-current={id === current ? 'page' : undefined}>
				<span class="name">{m.grammar.terms[id].name}</span>
				{#if HINTS[id]}<span class="question" lang="uk">{HINTS[id]}</span>{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr));
		gap: 1px 0.75rem;
		margin: 0;
		padding: 0;
		font-family: var(--font-text);
		font-size: var(--text-sm);
		list-style: none;
	}

	/* The page's own rule for links (TextPage) underlines them in blue; a list of names needs neither */
	ul li a {
		display: grid;
		padding: 0.35rem 0.5rem;
		border-radius: var(--radius-sm);
		color: var(--ink);
		line-height: 1.3;
		text-decoration: none;
	}

	.name {
		color: var(--accent);
		font-weight: 600;
	}

	.question {
		color: var(--muted);
	}

	a.here {
		background: var(--accent-soft);
	}

	@media (hover: hover) {
		li a:hover {
			background: var(--surface-2);
		}
	}
</style>
