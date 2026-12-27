<!-- The phrases, dialogues, words by topic, numbers and moving to Ukraine
     without a connection. The service
     worker keeps this one page and answers with it when any of theirs cannot
     be reached: /dialogues/cafe is /phrases/offline?at=/dialogues/cafe
     (src/lib/offline.ts). Their text is in the scripts, so the pages are the
     real ones, rounds included. What needs the server is left out of them:
     words to look up or save, and recordings. What is practised here goes to
     the account from the next page opened with a connection.

     As with the flashcards (/review/offline), it comes with nobody's settings
     and takes them from the browser. Without `at` it lists what there is. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { barePath } from '#lib/address.ts';
	import Dialogue from '#lib/Dialogue.svelte';
	import { DIALOGUE_IDS, dialoguePath, isDialogue } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { keptSpoken } from '#lib/keep-phrases.ts';
	import { linkTo } from '#lib/link.ts';
	import { takeSettings } from '#lib/offline-settings.ts';
	import { OFFLINE_PHRASES, OFFLINE_SAVED, standIn, standsFor } from '#lib/offline.ts';
	import OfflineNote from '#lib/OfflineNote.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PhraseGroup from '#lib/PhraseGroup.svelte';
	import { MOVING_PATH, isMoving } from '#lib/moving.ts';
	import { NUMBER_SET_IDS, isNumberSet, numberPath } from '#lib/numbers/sets.ts';
	import NumberSet from '#lib/NumberSet.svelte';
	import { GROUP_IDS, groupPath, isGroup } from '#lib/phrases.ts';
	import Replies from '#lib/Replies.svelte';
	import { OFFLINE_REVIEW } from '#lib/review/offline.ts';
	import { useSettings } from '#lib/settings.ts';
	import { WORD_TOPIC_IDS, isWordTopic, topicPath } from '#lib/word-topics.ts';
	import WordTopic from '#lib/WordTopic.svelte';
	import Dialogues from '../../dialogues/+page.svelte';
	import Moving from '../../moving-to-ukraine/+page.svelte';
	import Numbers from '../../numbers/+page.svelte';
	import Topics from '../../topics/+page.svelte';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** The page asked for. Read in the browser: the kept copy was made without one. */
	let at = $state('');
	/** The lines whose sound is here; until that is known, nothing is shown that could offer one. */
	let spoken = $state.raw<Record<string, string> | null>(null);
	let [, part, id = ''] = $derived(at.split('/'));
	/** The site has answered since this page was opened. */
	let online = $state(false);
	/** The flashcards are kept as well. */
	let flashcards = $state(false);
	/** And the saved words. */
	let savedWords = $state(false);

	onMount(() => {
		takeSettings(settings, OFFLINE_PHRASES);
		void keptSpoken().then((kept) => (spoken = kept));
		void caches.match(OFFLINE_REVIEW, { ignoreVary: true }).then((kept) => (flashcards = !!kept)).catch(() => {});
		void caches.match(OFFLINE_SAVED, { ignoreVary: true }).then((kept) => (savedWords = !!kept)).catch(() => {});
	});
	$effect(() => {
		at = page.url.searchParams.get('at') ?? '';
	});

	// Every way out is a page loaded in full, as on /review/offline: the frame
	// round this one takes nobody to be signed in. From one kept page to the
	// next nothing need be loaded until the site has answered. The browser's word
	// for it was taken until 2026-12-25: on a line that brings nothing it says
	// "online", and each link here took 12 seconds.
	beforeNavigate((navigation) => {
		if (navigation.willUnload || !navigation.to?.url) return;
		const { url, route } = navigation.to;
		if (route.id === OFFLINE_PHRASES) return;
		navigation.cancel();
		const kept = online ? null : standIn(barePath(url.pathname));
		if (kept?.page === OFFLINE_PHRASES) void goto(linkTo(kept.address));
		// The flashcards' or the saved words' own kept page, whose address the service worker waits less for
		else location.href = kept ? linkTo(kept.address) : url.href;
	});

	const parts = $derived([
		...(flashcards ? [{ title: m.review.open, links: [{ href: '/review', name: m.error.toFlashcards }] }] : []),
		...(savedWords ? [{ title: m.pageTitle.saved, links: [{ href: '/saved', name: m.savedPage.offline.toWords }] }] : []),
		{ title: m.pageTitle['moving-to-ukraine'], links: [{ href: MOVING_PATH, name: m.moving.all }] },
		{ title: m.pageTitle.phrases, links: GROUP_IDS.map((group) => ({ href: groupPath(group), name: m.phrases.group[group] })) },
		{ title: m.pageTitle.dialogues, links: DIALOGUE_IDS.map((each) => ({ href: dialoguePath(each), name: m.dialogues.name[each] })) },
		{ title: m.pageTitle.topics, links: WORD_TOPIC_IDS.map((topic) => ({ href: topicPath(topic), name: m.topics.name[topic] })) },
		{ title: m.pageTitle.numbers, links: NUMBER_SET_IDS.map((set) => ({ href: numberPath(set), name: m.numbers.name[set] })) }
	]);
</script>

<div class="ui-page note">
	<OfflineNote
		icon="message" busy bind:online works={m.offlinePhrases.works} link={m.offlinePhrases.open}
		back={linkTo(standsFor(page.url, OFFLINE_PHRASES))}
	/>
	{#if at}<p><a href={linkTo(OFFLINE_PHRASES)}>{m.offlinePhrases.all}</a></p>{/if}
</div>

{#key at}
	{#if part === 'phrases' && spoken}
		<PhraseGroup id={isGroup(id) ? id : GROUP_IDS[0]} sounds={{}} {spoken} />
	{:else if part === 'dialogues' && isDialogue(id) && spoken}
		<Dialogue {id} {spoken} />
	{:else if part === 'dialogues' && !id}
		<Dialogues />
	{:else if part === 'topics' && isWordTopic(id)}
		<WordTopic {id} sounds={{}} />
	{:else if part === 'topics' && !id}
		<Topics />
	{:else if part === 'moving-to-ukraine' && isMoving(id) && spoken}
		<Replies {id} {spoken} />
	{:else if part === 'moving-to-ukraine' && !id}
		<Moving />
	{:else if part === 'numbers' && isNumberSet(id) && spoken}
		<NumberSet {id} sounds={{}} {spoken} />
	{:else if part === 'numbers' && !id}
		<Numbers />
	{:else if !at || spoken}
		<PageMeta title="{m.offlinePhrases.title} · {m.meta.site}" description={m.offlinePhrases.works} />
		<div class="ui-page page">
			<h1 class="ui-title">{m.offlinePhrases.title}</h1>
			{#each parts as { title, links } (title)}
				<section>
					<h2>{title}</h2>
					<ul>
						{#each links as { href, name } (href)}<li><a href={linkTo(href)}>{name}</a></li>{/each}
					</ul>
				</section>
			{/each}
		</div>
	{/if}
{/key}

<style>
	.note {
		max-width: var(--prose);
		padding-top: 1rem;
	}

	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-stack);
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p,
	h2,
	ul {
		margin: 0;
	}

	h2 {
		font-size: var(--text-lg);
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
		padding: 0;
		list-style: none;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
</style>
