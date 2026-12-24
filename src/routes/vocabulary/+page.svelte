<!-- /vocabulary: the words by topic, the numbers and the look-alikes, behind one
     link of /learn (the owner's wish, 2026-12-23). -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import HubPage from '#lib/learn/HubPage.svelte';
	import { NUMBER_SET_IDS, numberPath } from '#lib/numbers/sets.ts';
	import { useSettings } from '#lib/settings.ts';
	import { WORD_TOPIC_IDS, topicPath } from '#lib/word-topics.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let further = $derived({
		topics: WORD_TOPIC_IDS.map((id) => ({ href: topicPath(id), name: m.topics.name[id] })),
		numbers: NUMBER_SET_IDS.map((id) => ({ href: numberPath(id), name: m.numbers.name[id] }))
	});
</script>

<HubPage hub="vocabulary" title={m.pageTitle.vocabulary} {further} />
