<!-- The alphabet as the trainer (/alphabet) sets it out: a wall chart, all 33
     letters in their own order, then the apostrophe. A tile shows the letter,
     its Latin and a word to meet it in, and is coloured in, in the site's
     blue, as the letter is learnt: faintly while it is being learnt, plainly
     once it is known. Pressed, it is heard, and what there is to know of it opens in the
     chart, under the tile's own row.

     Over the chart stand the six groups, as chips to practise by; the letters
     of the groups chosen are ringed. Until 2026-12-21 each group was a card
     holding its letters: six boxes of one weight, the letters small in them,
     and the alphabet's own order nowhere to be seen. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { RadioGroup } from 'bits-ui';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import { knownAmong, metAmong, stateOf, type Progress } from '#lib/alphabet/drill.ts';
	import {
		ALPHABET_LETTERS, GROUP_IDS, HAND_CHANGES, HAND_LOOKS_LIKE, LETTERS, LOOKS_LIKE, countLetters, isSign, letterInfo, lettersOf, pair, written, type GroupId
	} from '#lib/alphabet/letters.ts';
	import { RECORDINGS } from '#lib/alphabet/recordings.ts';
	import { letterPath } from '#lib/browse.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		label,
		progress,
		hand,
		chosen,
		onhand,
		onchoose,
		onplay
	}: {
		/** What the tiles are together, for a screen reader: "The letters". */
		label: string;
		/** Of the letters as they are shown: printed, or handwritten. */
		progress: Progress;
		/** The letters are shown as they are written by hand. */
		hand: boolean;
		onhand: (hand: boolean) => void;
		/** The groups to practise; none after "Deselect all". */
		chosen: readonly GroupId[];
		onchoose: (groups: GroupId[]) => void;
		/** Play the recording at this address. */
		onplay: (url: string) => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** The letter on the two buttons. Known again in both styles, and not taken for a Latin one: д by hand looks like "Dg". */
	const SAMPLE = { print: 'Жж', hand: written('ж') };

	/** The letter whose details are open, if any. */
	let open = $state<string | null>(null);
	let info = $derived(open === null ? undefined : letterInfo(open));

	function press(letter: string) {
		open = open === letter ? null : letter;
		const recording = RECORDINGS[letter];
		if (open && recording) onplay(recording.src);
	}

	// Counted as the rest of the page counts: the apostrophe is no letter
	const ALL = ALPHABET_LETTERS.map(({ letter }) => letter);
	let known = $derived(knownAmong(progress, ALL));
	let learning = $derived(metAmong(progress, ALL) - known);
	let all = $derived(chosen.length === GROUP_IDS.length);
	let inRound = $derived(countLetters(lettersOf(chosen)));
</script>

<div class="groups no-print">
	<div class="choose">
		<h2 id="letter-groups">{m.alphabet.choose}</h2>
		<!-- Beside the heading, not a seventh chip: the row of chips scrolls on a
		     phone, and there the end of it is out of sight. One button that says
		     what it will do, so it has no pressed state to contradict its words. -->
		<button type="button" class="all" onclick={() => onchoose(all ? [] : [...GROUP_IDS])}>
			{all ? m.alphabet.deselectAll : m.alphabet.selectAll}
		</button>
	</div>
	<div class="ui-scroll-row chips" role="group" aria-labelledby="letter-groups">
		{#each GROUP_IDS as id (id)}
			{@const on = chosen.includes(id)}
			<button
				type="button"
				class="ui-chip"
				aria-pressed={on}
				onclick={() => onchoose(on ? chosen.filter((other) => other !== id) : [...chosen, id])}
			>
				{m.alphabet.group[id].name}
			</button>
		{/each}
	</div>
	<!-- What makes the group a group: there is room to say it of one, not of six -->
	{#if chosen.length === 1}<p class="note">{m.alphabet.group[chosen[0]].note}</p>{/if}
	<!-- Why the button that starts a round is off -->
	{#if !chosen.length}<p class="note" role="status">{m.alphabet.chooseOne}</p>{/if}
</div>

<!-- Printed or handwritten. Each button shows a letter in its own style: until
     2026-12-24 they were two small grey words, easy to pass over. -->
<div class="style no-print">
	<h2 id="letter-style">{m.alphabet.styleLabel}</h2>
	<RadioGroup.Root
		class="ui-segmented"
		orientation="horizontal"
		aria-labelledby="letter-style"
		value={hand ? 'hand' : 'print'}
		onValueChange={(value) => onhand(value === 'hand')}
	>
		<RadioGroup.Item class="ui-segment" value="print">
			<span class="sample print" lang="uk" aria-hidden="true">{SAMPLE.print}</span>{m.alphabet.style.print}
		</RadioGroup.Item>
		<RadioGroup.Item class="ui-segment" value="hand">
			<span class="sample hand" lang="uk" aria-hidden="true">{SAMPLE.hand}</span>{m.alphabet.style.hand}
		</RadioGroup.Item>
	</RadioGroup.Root>
</div>
{#if hand}
	<div class="changes">
		<p class="note">{m.alphabet.handNote}</p>
		<!-- Printed, then handwritten. A screen reader has nothing to hear in it: the two are one letter -->
		<ul aria-hidden="true" lang="uk">
			{#each HAND_CHANGES as letter (letter)}
				<li><span class="print">{letter}</span><Icon name="arrow-right" size={14} /><span class="hand">{letter}</span></li>
			{/each}
		</ul>
		<p class="note">{m.alphabet.handTip}</p>
	</div>
{/if}

<!-- What the colour and the ring mean. A number only once there is one to tell -->
<p class="legend no-print">
	<span><i class="swatch known"></i>{m.alphabet.legend.known}{#if known}{' '}<b>{known}</b>{/if}</span>
	<span><i class="swatch learning"></i>{m.alphabet.legend.learning}{#if learning}{' '}<b>{learning}</b>{/if}</span>
	<span><i class="swatch ringed"></i>{m.alphabet.legend.round} <b>{inRound}</b></span>
</p>

<ul class="chart" class:handwritten={hand} aria-label={label}>
	{#each LETTERS as { letter, group, upper, latin, example } (letter)}
		{@const state = stateOf(progress[letter])}
		{@const picked = chosen.includes(group)}
		<li class:sign={!upper}>
			<button
				type="button"
				class="tile"
				class:picked
				data-state={state}
				aria-expanded={open === letter}
				aria-controls="letter-details"
				onclick={() => press(letter)}
			>
				<span class="glyph" lang="uk">{hand ? written(letter) : upper + letter}</span>
				<span class="latin" class:name={!latin}>{latin || m.alphabet.sign[letter]}</span>
				<span class="word" lang="uk">{example}</span>
				<span class="ui-sr-only">, {m.alphabet.state[state]}{#if picked}, {m.alphabet.legend.round}{/if}</span>
			</button>
		</li>

		{#if info && open === letter}
			{@const recording = RECORDINGS[letter]}
			<li class="ui-card details" id="letter-details">
				<div class="head">
					<span class="big" lang="uk">{pair(letter)}</span>
					{#if recording}
						<button type="button" class="ui-icon-btn play" aria-label={m.alphabet.details.listen} title={m.alphabet.details.listen} onclick={() => onplay(recording.src)}>
							<Icon name="speaker" />
						</button>
					{/if}
				</div>
				<dl>
					{#if latin}
						<div>
							<dt>{m.alphabet.details.latin}</dt>
							<dd><b>{latin}</b>{#if LOOKS_LIKE[letter]}<span>{m.alphabet.looksLike(LOOKS_LIKE[letter])}</span>{/if}</dd>
						</div>
					{/if}
					<div>
						<dt>{m.alphabet.details.hand}</dt>
						<dd>
							<!-- Read out it would be the letter and the word over again -->
							<span class="hand written" lang="uk" aria-hidden="true">{written(letter)}&ensp;{example}</span>
							{#if HAND_LOOKS_LIKE[letter]}<span>{m.alphabet.looksLike(HAND_LOOKS_LIKE[letter])}</span>{/if}
						</dd>
					</div>
					<div><dt>{m.alphabet.details.name}</dt><dd lang="uk">{info.name}</dd></div>
					<div>
						<dt>{m.alphabet.details.sound}</dt>
						<dd>
							{#if info.ipa}<span class="ipa">/{info.ipa}/</span>{/if}
							<!-- English only, as the dictionary's meanings are -->
							<span lang="en">{info.hint}</span>
							<!-- The recording this one was cut from: its author and licence are on its Commons page -->
							{#if recording}<a class="more" href={recording.page}>{m.word.recording}</a>{/if}
						</dd>
					</div>
					<div>
						<dt>{m.alphabet.details.example}</dt>
						<dd>
							<Headword text={example} size="sm" href={wordPath(example)} />
							<span class="muted" lang="en">{info.meaning}</span>
							{#if !isSign(letter)}
								<a class="more" href={linkTo(letterPath(letter))}>{m.alphabet.details.words(upper)}</a>
							{/if}
						</dd>
					</div>
				</dl>
				<button type="button" class="ui-icon-btn close" aria-label={m.alphabet.details.close} title={m.alphabet.details.close} onclick={() => (open = null)}>
					<Icon name="x" size={18} />
				</button>
			</li>
		{/if}
	{/each}
</ul>

<style>
	h2,
	p,
	dl,
	dd {
		margin: 0;
	}

	.groups {
		display: grid;
		/* Or the row of chips, which scrolls on a phone, would widen the page */
		grid-template-columns: minmax(0, 1fr);
		gap: 0.5rem;
		margin-top: 0.5rem;
		/* What .ui-scroll-row takes back at the edges: the page's own padding on a phone */
		--sheet-pad: 0.75rem;
	}

	h2 {
		color: var(--on-page);
		font-family: var(--font-text);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.choose {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.75rem;
	}

	.all {
		min-height: 1.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	@media (pointer: coarse) {
		.all {
			min-height: 2.75rem;
		}
	}

	.chips {
		gap: 0.5rem;
		padding-block: 3px; /* the focus ring, which a row that scrolls would cut */
	}

	.note {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.style {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
	}

	/* Plainer than other segments, and the one chosen as blue as the chips above */
	.style :global(.ui-segmented) {
		border-color: var(--border-strong);
		background: var(--surface);
	}

	.style :global(.ui-segment) {
		gap: 0.5rem;
		min-height: 2.75rem;
		/* Side by side on a phone in Ukrainian too, whose words are the longer */
		padding: 0.2rem 0.75rem;
		color: var(--ink);
		font-size: var(--text-md);
	}

	.style :global(.ui-segment[data-state='checked']) {
		background: var(--accent);
		color: var(--accent-ink);
	}

	/* Of one height, so that the two styles stand level and neither button is the taller */
	.sample {
		font-size: 1.6rem;
		line-height: 2.2rem;
	}

	.sample.hand {
		font-size: 2.1rem;
	}

	.changes {
		display: grid;
		gap: 0.4rem;
	}

	.changes ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.changes li {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.1rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		color: var(--ink);
		font-size: 1.5rem;
		line-height: 1.5;
	}

	.changes .hand {
		font-size: 2rem;
		line-height: 1.1;
	}

	.changes li :global(svg) {
		color: var(--muted);
	}

	.print {
		font-family: var(--font-headword);
		font-weight: 800;
	}

	.hand,
	.handwritten .glyph,
	.handwritten .word {
		font-family: var(--font-hand);
		font-weight: 400;
	}

	.written {
		font-size: 2rem;
		line-height: 1.3;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.1rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.swatch {
		box-sizing: border-box;
		width: 1.1rem;
		height: 1.1rem;
		border: 1px solid var(--known-line);
		border-radius: var(--radius-sm);
	}

	.swatch.known {
		background: var(--known);
	}

	.swatch.learning {
		background: var(--known-soft);
	}

	.swatch.ringed {
		border: 3px solid var(--accent);
		background: var(--surface);
	}

	/* As many tiles to a row as the screen and the reader's text size allow:
	   four on a phone. `dense` is what lets the details stand right after
	   their letter for the keyboard and a screen reader, and yet under its
	   whole row: the letters that follow fill the row up before them. */
	.chart {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(4.9rem, 1fr));
		grid-auto-flow: row dense;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tile {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.1rem;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		padding: 0.6rem 0.1rem 0.55rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-md);
		background: var(--surface);
		color: var(--ink);
		cursor: pointer;
	}

	@media (hover: hover) {
		.tile:hover {
			border-color: var(--ink-2);
		}
	}

	.tile[data-state='learning'] {
		border-color: var(--known-line);
		background: var(--known-soft);
	}

	.tile[data-state='known'] {
		border-color: var(--known-line);
		background: var(--known);
	}

	/* In the round. Drawn inside, so that the ring moves nothing */
	.tile.picked {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 2px var(--accent);
	}

	/* Its details are open: joined to them by an edge of ink */
	.tile[aria-expanded='true'] {
		outline: 2px solid var(--ink);
		outline-offset: 1px;
	}

	.tile:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.glyph {
		font-family: var(--font-headword);
		font-size: 1.9rem;
		font-weight: 800;
		line-height: 1.15;
		white-space: nowrap;
	}

	.latin {
		font-weight: 700;
		line-height: 1.3;
	}

	/* "apostrophe", in a tile made for "shch" */
	.latin.name {
		font-size: var(--text-xs);
		line-height: 1.65;
	}

	.word {
		color: var(--ink-2);
		font-size: var(--text-xs);
	}

	.tile[data-state='known'] .word {
		color: inherit;
	}

	/* The handwritten word is drawn smaller on its line than the text face */
	.handwritten .word {
		font-size: 1.6rem;
		line-height: 1.1;
	}

	/* Room for the whole alphabet at once: three rows of eleven, and the
	   apostrophe, which is no letter, lying under the last three */
	@media (min-width: 62rem) {
		.chart {
			grid-template-columns: repeat(11, minmax(0, 1fr));
			gap: 0.5rem;
		}

		.tile {
			padding-block: 0.85rem 0.75rem;
		}

		.glyph {
			font-size: 2.3rem;
		}

		.sign {
			grid-column: -4 / -1;
		}

		.sign .tile {
			grid-auto-flow: column;
			align-items: center;
			justify-content: center;
			gap: 0.75rem;
			padding-block: 0.3rem;
		}

		.sign .glyph {
			height: 1.6rem;
		}
	}

	.details {
		position: relative;
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 2rem;
		padding: 1rem 1.25rem;
	}

	.head {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.big {
		font-family: var(--font-headword);
		font-size: 3.6rem;
		font-weight: 800;
		line-height: 1.1;
		white-space: nowrap;
	}

	.play {
		width: 3rem;
		height: 3rem;
		border: 0;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-ink);
	}

	@media (hover: hover) {
		.play:hover {
			background: var(--link-hover);
			color: var(--accent-ink);
		}
	}

	.close {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
	}

	dl {
		display: grid;
		flex: 1 1 18rem;
		gap: 0.25rem;
		min-width: 0;
	}

	dl div {
		display: grid;
		grid-template-columns: 4.5rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.75rem;
	}

	dt,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	dd {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.15rem 0.6rem;
	}

	.ipa {
		font-family: var(--font-ipa);
	}

	.more {
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	/* A wall chart: which letters are known or in the round is one learner's */
	@media print {
		.tile,
		.tile[data-state],
		.tile[aria-expanded='true'],
		.tile.picked {
			border-color: var(--border-strong);
			background: none;
			box-shadow: none;
			outline: 0;
		}
	}
</style>
