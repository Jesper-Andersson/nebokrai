<!-- Which of a spelling's meanings a saved word stands for: a button that
     opens a menu of them, one ticked. On the Saved page and on the back of a
     flashcard, for a saved word with more than one entry: коса́ a braid or
     ко́са a cockeyed woman. Words saved before the site kept their meaning
     (meaning.ts) show the commonest one, and only the learner knows better. -->
<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import { messagesFor, posLabel } from '#lib/i18n.ts';
	import { glossAt, meaningKey, type EntryMeaning } from '#lib/meaning.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import type { WordSummary } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import Icon from './Icon.svelte';
	import Stressed from './Stressed.svelte';
	import { UNDO_DELAY, useToasts } from './toasts.ts';

	let { shown, entries }: {
		/** What the word shows now. */
		shown: Pick<WordSummary, 'word' | 'headword' | 'pos' | 'glosses'>;
		entries: EntryMeaning[];
	} = $props();

	const settings = useSettings();
	const saved = useSaved();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	const keyOf = (entry: EntryMeaning) => meaningKey(entry, entry.gloss) ?? '';
	let value = $derived.by(() => {
		const now = entries.find((entry) => glossAt(keyOf(entry), shown, shown.glosses) >= 0);
		return now ? keyOf(now) : '';
	});

	async function choose(key: string) {
		if (key === value) return;
		if (await saved.setMeaning(shown.word, key)) return;
		toaster.addToast(saved.expired
			? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginToSave, headword: shown.headword, login: true } }
			: { data: { title: m.toast.notSaved, headword: shown.headword } });
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger class="ui-meaning" aria-label="{m.meaning.change}: {shown.word}">
		{m.meaning.change}<Icon name="chevron-down" size={14} />
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<DropdownMenu.Content class="ui-popover ui-menu ui-meanings" align="start" sideOffset={6} collisionPadding={8} aria-label={m.meaning.which}>
			<DropdownMenu.RadioGroup {value} onValueChange={(key) => void choose(key)}>
				{#each entries as entry (keyOf(entry))}
					<DropdownMenu.RadioItem class="ui-menu-item" value={keyOf(entry)}>
						<span>
							<span lang="en">{entry.gloss}</span>
							<span class="ui-menu-note"><b lang="uk"><Stressed text={entry.headword} /></b> {posLabel(m, entry.pos).toLocaleLowerCase(settings.lang)}</span>
						</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
	/* Drawn by Bits UI, the menu at the end of <body>: global, with names of their own */
	:global(.ui-meaning) {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		cursor: pointer;
	}

	:global(.ui-meaning:hover) {
		color: var(--ink);
	}

	/* A meaning can be a long sentence, and a word can have five */
	:global(.ui-popover.ui-menu.ui-meanings) {
		max-width: min(24rem, calc(100vw - 1rem));
		max-height: min(24rem, 60dvh);
		overflow-y: auto;
	}

	:global(.ui-meanings .ui-menu-item) {
		overflow-wrap: anywhere;
	}

	:global(.ui-meanings .ui-menu-item::before) {
		flex: none;
	}
</style>
