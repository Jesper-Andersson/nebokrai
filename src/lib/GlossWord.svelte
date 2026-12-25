<!-- A word of an example sentence that tells what it is: pressed, or with a
     mouse rested on, it opens a small card under itself (design A in Figma,
     "Glosses", 2026-11-15):

       скля́нка  noun · feminine
       скля́нку: accusative singular
       glass (drinking vessel)
       Open word →                    [save]
       Want this card on any page? Get the extension   [x]

     Built as Term.svelte is: a Bits UI Popover, which a phone opens with a
     press, not a tooltip, which needs a pointer. The card is drawn at the end
     of <body>, so its styles are the global `ui-gloss` classes in app.css.
     It asks /api/gloss (docs/api.md) the first time it opens, with the words
     either side, so that ласка after будь reads as будь ла́ска, "please".
     A lookup that fails says so and can be asked again: until 2026-12 it said
     that the word was not in the dictionary, and went on saying it until the
     page was reloaded. What comes is read out as it arrives. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { Popover } from 'bits-ui';
	import { tick } from 'svelte';
	import { askJson, posting } from '#lib/ask.ts';
	import { dropHint, wantsHint } from '#lib/extension.ts';
	import { labelIn } from '#lib/form-label.ts';
	import type { Gloss, GlossAnswer } from '#lib/gloss.ts';
	import { messagesFor, posLabel, tagLabel } from '#lib/i18n.ts';
	import { meaningKey } from '#lib/meaning.ts';
	import { placeOf } from '#lib/met.ts';
	import { useQuickSearch } from '#lib/quick-search.svelte.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { pageMoved } from '#lib/still-pointer.ts';
	import Icon from './Icon.svelte';
	import Mixed from './Mixed.svelte';
	import SaveButton from './SaveButton.svelte';
	import Stressed from './Stressed.svelte';

	let {
		text,
		before,
		after,
		stop = false,
		marked = false,
		quiet = false,
		within,
		line,
		note,
		tabindex
	}: {
		/** The word as the sentence has it: склянку */
		text: string;
		/** The one or two words either side, only when spaces alone stand between (never across a comma). */
		before?: string;
		after?: string;
		/** A full stop comes right after: тис. may be an abbreviation. */
		stop?: boolean;
		/** A word the reader has not learnt yet, in a story: underlined (`unknown` in app.css). */
		marked?: boolean;
		/**
		 * The word is from a text of the reader's own (/read/your-text), which
		 * may be private. It is asked about with a POST, because an address is
		 * written in the request logs and kept in the caches, and a word that is
		 * not found has no search button, because searches are kept (stats.ts).
		 */
		quiet?: boolean;
		/** The poem or story the word stands in, by its id or slug: the meaning that fits it goes first (text-meanings.ts). */
		within?: string;
		/** The line of that text, poem/hope/4: a word saved from here is shown in it on its flashcard (met.ts). */
		line?: string;
		/**
		 * What the word means here, written by hand (poems.ts), in place of the
		 * dictionary's answer, which is not asked for. `entry` is the word to open,
		 * and `meaning` the one of its meanings to save it with (meaning.ts).
		 */
		note?: { text: string; entry?: string; meaning?: string };
		/** -1 for a word that the arrow keys reach, and not Tab (Sentence.svelte). */
		tabindex?: number;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	const quick = useQuickSearch();
	let place = $derived(line && !quiet ? placeOf(line, text) : undefined);

	// The same pause as a grammar word's note: a pointer passing along the
	// line opens nothing, one resting on a word does not wait long
	const HOVER_OPEN = 400;
	const HOVER_CLOSE = 300;

	/** The tags worth a word on a small card: what a learner needs to use it. */
	const SHOWN_TAGS = new Set(['masculine', 'feminine', 'neuter', 'perfective', 'imperfective']);

	let open = $state(false);
	/** The mouse was moved onto the word; it did not appear, or scroll, under a mouse at rest. */
	let sought = $state(true);
	/** Where the mouse rested when the word came to it. */
	let restedAt = { x: 0, y: 0 };
	let stirred = false;

	// The popover's own handler runs after this one, and reads `sought`
	function onpointerenter(event: PointerEvent) {
		sought = stirred || !pageMoved(event);
		restedAt = { x: event.clientX, y: event.clientY };
	}

	/** The mouse at rest moves after all: the word is entered anew, as nothing says so by itself. */
	function onpointermove(event: PointerEvent) {
		if (sought || (event.clientX === restedAt.x && event.clientY === restedAt.y)) return;
		stirred = true;
		event.currentTarget?.dispatchEvent(new PointerEvent('pointerenter', event));
		stirred = false;
	}
	let answer = $state.raw<GlossAnswer | null>(null);
	let asking = $state(false);
	let failed = $state(false);
	let card = $state<HTMLElement | null>(null);
	const saidId = $props.id();
	// The card's last line offers the browser extension, which shows this card
	// on any page: to a visitor on a computer who has neither got it nor put
	// the line away (extension.ts). Asked each time the card opens.
	let hint = $state(false);

	let main = $derived(answer && (answer.phrase ?? answer.readings[0] ?? null));
	let others = $derived(answer ? (answer.phrase ? answer.readings : answer.readings.slice(1)) : []);

	/** A form's label in the reader's language: the answer has them in English. */
	const said = (label: string) =>
		settings.lang === 'en' ? label : labelIn(label, (tag) => tagLabel(m, settings.lang, tag));

	async function ask() {
		if (asking) return;
		asking = true;
		// With its capital, which tells Ві́ра from ві́ра
		const asked: Record<string, string> = { w: text.normalize('NFC').replaceAll('\u0301', '') };
		if (before) asked.before = plain(before);
		if (after) asked.after = plain(after);
		if (within) asked.in = within;
		try {
			const found = quiet
				? await askJson<GlossAnswer>('/api/gloss', posting({ ...asked, stop }))
				: await askJson<GlossAnswer>(`/api/gloss?${new URLSearchParams(stop ? { ...asked, stop: '1' } : asked)}`);
			// "Try again" goes when the answer comes: the keyboard stays in the card
			const inside = card?.contains(document.activeElement);
			answer = found;
			failed = false;
			await tick();
			if (inside && !card?.contains(document.activeElement)) card?.focus();
		} catch {
			failed = true;
		} finally {
			asking = false;
		}
	}

	function onOpenChange(now: boolean) {
		if (now && !answer && !note) {
			// Failed the last time: looked up afresh, not told of the old failure
			if (!asking) failed = false;
			void ask();
		}
		if (now && !note) hint = wantsHint();
	}

	function grammar(gloss: Gloss): string {
		const name = posLabel(m, gloss.pos).toLocaleLowerCase(settings.lang);
		const tags = gloss.tags.filter((t) => SHOWN_TAGS.has(t)).map((t) => tagLabel(m, settings.lang, t));
		return [name, ...tags].join(' · ');
	}

	function putHintAway() {
		dropHint();
		hint = false;
	}

	function search() {
		open = false;
		quick.openWith(plain(text));
	}
</script>

<Popover.Root bind:open {onOpenChange}
	><Popover.Trigger {tabindex} class={['ui-gloss-word', [...text].length === 1 ? 'short' : '', marked ? 'unknown' : ''].filter(Boolean).join(' ')} openOnHover={sought} {onpointerenter} {onpointermove} openDelay={HOVER_OPEN} closeDelay={HOVER_CLOSE}
		>{text}</Popover.Trigger
	><Popover.Portal>
		<Popover.Content class="ui-popover ui-gloss" sideOffset={6} collisionPadding={8} aria-label={text} aria-describedby={saidId} bind:ref={card}>
			<!-- Read out as it changes, and again as the card's description when
			     it opens with the answer already here. The links and buttons are
			     outside it, or they would be read as part of the meaning. -->
			<div class="ui-gloss-said" id={saidId} role="status">
				{#if note}
					<p class="ui-gloss-head"><b lang="uk">{text}</b></p>
					<p class="ui-gloss-meaning"><Mixed text={note.text} /></p>
				{:else if main}
					<p class="ui-gloss-head">
						<b lang="uk"><Stressed text={main.headword} /></b>
						<span class="ui-gloss-muted">{grammar(main)}</span>
					</p>
					{#if main.forms.length}
						<p>
							{#each main.forms as group, i (group.form)}{#if i}{' · '}{/if}<span lang="uk"
									><Stressed text={group.form} /></span
								>: {group.labels.map(said).join('; ')}{/each}
						</p>
					{/if}
					{#if main.through}
						<p>
							{#if main.through.kind === 'nonstandard'}<s lang="uk">{main.through.word}</s>{:else}<span lang="uk"><Stressed text={main.through.word} /></span>{/if}
							{m.card.through[main.through.kind]}
						</p>
					{/if}
					{#if main.meaning}
						<p class="ui-gloss-meaning" lang="en">{main.meaning}</p>
						{#if main.base}
							<p class="ui-gloss-meaning"><b lang="uk"><Stressed text={main.base.headword} /></b>: <span lang="en">{main.base.meaning}</span></p>
						{/if}
						{#if main.more}
							<p class="ui-gloss-more">
								{m.word.gloss.more} <span lang="en">{main.more.join('; ')}</span>{#if main.left}{' '}{m.word.gloss.left(main.left)}{/if}
							</p>
						{/if}
					{:else}
						<p class="ui-gloss-muted">{main.kind ? m.card.kind[main.kind] : m.card.noEntry}</p>
					{/if}
					{#if others.length}
						<p class="ui-gloss-also">
							{m.word.gloss.also}
							{#each others as other, i (i)}{#if i}{'; '}{/if}<b lang="uk"><Stressed text={other.headword} /></b>
								<span class="ui-gloss-muted">{posLabel(m, other.pos).toLocaleLowerCase(settings.lang)}</span
								>{#if other.meaning}: <span lang="en">{other.meaning}</span>{/if}{/each}
						</p>
					{/if}
				{:else if answer}
					<p>{m.word.gloss.missing}</p>
				{:else if asking || !failed}
					<p class="ui-gloss-muted">{m.word.gloss.loading}</p>
				{:else}
					<p>{m.word.gloss.failed}</p>
				{/if}
			</div>
			{#if note}
				{#if note.entry}
					<div class="ui-gloss-actions">
						<a href={linkTo(wordPath(note.entry))}>{m.word.gloss.open} →</a>
						<SaveButton word={note.entry} headword={note.entry} meaning={note.meaning} {place} size={18} />
					</div>
				{/if}
			{:else if main}
				{#if !main.vesum_only}
					<div class="ui-gloss-actions">
						<a href={linkTo(wordPath(main.word))}>{m.word.gloss.open} →</a>
						<SaveButton word={main.word} headword={main.headword} meaning={meaningKey(main, main.meaning)} {place} size={18} />
					</div>
				{/if}
				{#if hint}
					<p class="ui-gloss-hint">
						<span>{m.word.gloss.hint} <a href={linkTo('/extension')} onclick={dropHint}>{m.word.gloss.getExtension}</a></span>
						<button type="button" aria-label={m.word.gloss.hideHint} title={m.word.gloss.hideHint} onclick={putHintAway}
							><Icon name="x" size={14} /></button
						>
					</p>
				{/if}
			{:else if answer}
				{#if !quiet}
					<div class="ui-gloss-actions">
						<button type="button" onclick={search}>{m.word.gloss.search}</button>
					</div>
				{/if}
			{:else if failed}
				<!-- Stays while the word is asked again, so the keyboard keeps its place -->
				<div class="ui-gloss-actions">
					<button type="button" aria-disabled={asking} onclick={ask}>{m.word.gloss.retry}</button>
				</div>
			{/if}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
