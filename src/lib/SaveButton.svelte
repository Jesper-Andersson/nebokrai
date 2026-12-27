<!-- The bookmark that saves a word or removes it (Melt Toggle), with a tooltip
     and a message that offers Undo. Beside a saved word's bookmark is the
     button that sorts it into lists (ListPicker.svelte). Once the visitor has
     a list, saving a word opens that panel to ask where the word goes, until
     they choose a default there.
     Given the meaning shown beside it, it saves the word with that one
     (meaning.ts). On a word saved with another meaning (за́мок the castle,
     beside замо́к the lock) it stands empty, and a press changes the card to
     this one: a spelling has one card.
     In a row that begins at the left (a word's page), the buttons after the
     bookmark are given as its children: the list button then comes after them,
     in room kept for it. Coming in before the bookmark it moved the row, and
     on a laptop stood where the bookmark had been, under a second press.
     In a list whose rows have columns, `columns` keeps the list button's room
     on every row, saved or not: without it the second column of a saved word
     began about 20px left of the others (/look-alikes and /topics, seen by the
     owner on 2026-12-24). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { mergeProps } from 'bits-ui';
	import { Toggle } from 'melt/builders';
	import { messagesFor } from '#lib/i18n.ts';
	import { listPath } from '#lib/lists.ts';
	import { looksAlike, parseMeaning } from '#lib/meaning.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import Icon from './Icon.svelte';
	import ListPicker from './ListPicker.svelte';
	import Tip from './Tip.svelte';
	import { UNDO_DELAY, useToasts } from './toasts.ts';

	let { word, headword, meaning, place, others, size = 18, columns = false, children }: {
		word: string;
		headword: string;
		/** What the word means where this button stands (meaningKey); without it the card shows the commonest meaning. */
		meaning?: string;
		/** The line of our own texts the word stands in here (met.ts): its flashcard shows it. */
		place?: string;
		/** The meanings that stand on the same page for the same spelling, each with a button of its own. */
		others?: readonly string[];
		size?: number;
		/** It ends a row with columns, which must stay where they are when the word is saved. */
		columns?: boolean;
		/** The buttons that stand after the bookmark, in a row that begins at the left. */
		children?: Snippet;
	} = $props();

	const settings = useSettings();
	const savedWords = useSaved();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	let pickerOpen = $state(false);

	/** Saved, and with another meaning than the one here. */
	let elsewhere = $derived.by(() => {
		const kept = savedWords.meaningOf(word);
		const here = parseMeaning(meaning);
		if (!kept || !here || kept === here) return false;
		// The two ласка have one stress and one part of speech: only the page that shows both can tell
		if (others?.includes(kept)) return true;
		return !looksAlike(kept, here);
	});

	/** The word is saved with another meaning: its card changes to this one. */
	function change(to: string) {
		const before = savedWords.meaningOf(word);
		const shown = toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.toast.meaningChanged,
				headword,
				undo: () => void (before && savedWords.setMeaning(word, before))
			}
		});
		void savedWords.setMeaning(word, to).then((ok) => {
			if (ok) return;
			toaster.removeToast(shown.id);
			toaster.addToast(savedWords.expired
				? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginToSave, headword, login: true } }
				: { data: { title: m.toast.notSaved, headword } });
		});
	}

	// The saved list is the source of truth; the toggle only reports the click.
	const toggle = new Toggle({
		value: () => savedWords.has(word) && !elsewhere,
		onValueChange: () => {
			if (elsewhere && meaning) return change(meaning);
			const before = savedWords.has(word);
			// Undo gives a removed word its meaning back too
			const had = savedWords.meaningOf(word);
			const savedAt = savedWords.savedAt(word);
			const from = savedWords.placeOf(word);
			// Removing a word takes it out of its lists; Undo puts it back in them.
			const lists = savedWords.listsOf(word).map((list) => list.id);
			// A new word goes where the visitor said new words go. With lists but
			// no such choice yet, it is saved first and the panel then asks: a
			// click on the bookmark always saves, whatever happens to the panel.
			const ask = !before && savedWords.lists.length > 0 && savedWords.defaultLists === null;
			const answer = before ? savedWords.remove(word) : savedWords.save(word, savedWords.defaultLists ?? [], parseMeaning(meaning), undefined, place);
			// A full list refuses the word: the button would else seem broken
			if (savedWords.has(word) === before) {
				toaster.addToast({ data: { title: m.topics.full, headword } });
				return;
			}
			pickerOpen = ask;
			// Saved without asking: the message is the only place that says where it went
			// and each name there opens its list.
			const into = before ? [] : savedWords.listsOf(word).map((list) => ({ name: list.name, href: listPath(list.id) }));
			const shown = toaster.addToast({
				closeDelay: UNDO_DELAY,
				data: {
					title: before ? m.toast.removed : into.length ? m.toast.savedTo : m.toast.saved,
					lists: into,
					headword,
					undo: () => void (before ? savedWords.save(word, lists, had, savedAt, from) : savedWords.remove(word))
				}
			});
			// The account refused and the change was undone: take back "Saved".
			void answer.then((ok) => {
				if (ok) return;
				toaster.removeToast(shown.id);
				if (savedWords.expired) {
					// "Try again later" would not help. It is sent once they are logged in (unsent.ts)
					toaster.addToast({
						closeDelay: UNDO_DELAY,
						data: { title: before ? m.toast.loginToRemove : m.toast.loginToSave, headword, login: true }
					});
				} else toaster.addToast({ data: { title: before ? m.toast.notRemoved : m.toast.notSaved, headword } });
			});
		}
	});

	let label = $derived(toggle.value ? m.card.unsave : elsewhere ? m.card.useMeaning : m.card.save);
</script>

{#snippet lists()}{#if toggle.value}<ListPicker words={[word]} {size} bind:open={pickerOpen} />{/if}{/snippet}

<!-- One box for the two buttons, so a row that spreads its items out keeps
     them together. The list button is there only for a saved word, and before
     the bookmark: these sit at the right-hand end of their row, so the
     bookmark stays where the finger is. -->
<span class="save" class:spread={children} class:columns>
	{#if !children}{@render lists()}{/if}
	<Tip {label}>
		{#snippet trigger(props)}
			<button
				{...mergeProps(props, toggle.trigger)}
				type="button"
				class="ui-icon-btn"
				aria-label="{label}: {headword.replaceAll('\u0301', '')}"
			>
				<Icon name="bookmark" {size} filled={toggle.value} />
			</button>
		{/snippet}
	</Tip>
	{#if children}
		{@render children()}
		{#if toggle.value}{@render lists()}{:else}<span class="ui-icon-btn room" aria-hidden="true"><Icon name="list" {size} /></span>{/if}
	{/if}
</span>

<style>
	.save {
		display: inline-flex;
		flex: none;
		align-items: center;
	}

	/* Its buttons are the row's own, and wrap with the others where text is set large */
	.spread {
		display: contents;
	}

	.room {
		visibility: hidden;
	}

	/* The width of two .ui-icon-btn. On a phone such rows are stacked, with no
	   column to keep, and the words need the room */
	@media (min-width: 601px) {
		.columns {
			justify-content: flex-end;
			min-width: 4.5rem;
		}
	}

	@media (min-width: 601px) and (pointer: coarse) {
		.columns {
			min-width: 5.5rem;
		}
	}
</style>
