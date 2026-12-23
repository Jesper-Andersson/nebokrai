<!-- /look-up: what is read to check something and not practised. The owner
     picked a list of its own for these (2026-12-23), so that they no longer
     stand among the exercises. -->
<script lang="ts">
	import { CASES, casePath } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import HubPage from '#lib/learn/HubPage.svelte';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let further = $derived({ explained: CASES.map((id) => ({ href: casePath(id), name: m.intro.caseTitle(m.grammar.terms[id].name) })) });
</script>

<HubPage hub="lookup" title={m.pageTitle['look-up']} {further} />
