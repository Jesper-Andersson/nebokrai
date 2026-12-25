<!-- One sentence of the grammar practice (/practice) and its answer. The
     sentence stands with a noun left out and the noun's dictionary form
     under it; the form that fits is chosen among four (keys 1 to 4) or typed
     into the gap, and the rule is then said under it: the preposition, the
     case it asks for and the question that case answers.

       Кава без [цук ] .       цукор
       без (without) → genitive
       Genitive answers кого? чого?

     A number's rule is said the same way, with whether it counts one or many:

       У мене 5 _____ .        книга
       5–20, 25… → genitive plural

     A verb's ending is asked the same way, its subject in bold, and its rule
     is the whole set of endings (practice/endings.ts):

       Ти _____ українською?    говорити
       -ити   я -ю  ти -иш  він, вона -ить …

     A typed answer that will not do climbs a ladder of hints, one step a try:
     first the ending to change, then the rule, then the answer itself with
     its ending marked and, where there is one, a note on that ending.

       цук~~ор~~ → цукр_          без (without) → genitive        цу́кр[у]
                                                              Many masculine…

     A right answer after the first or second step counts as answered with
     help; the third step counts as missed. "Hint" climbs the same steps
     unasked, as far as the rule. Choosing among four has one pick, and the
     rule can be shown before it. The page makes one of these for each
     sentence, so nothing here outlives it; the steps and what the answers do
     to the rule's schedule are src/lib/practice/round.ts.

     On a phone the card fills the screen under the header: the sentence in
     the middle of the free room, and at the foot a bar under the thumb with
     what answers (the four forms, or Check and the on-screen keyboard) and
     then Next. Everything that answering shows has its room kept from the
     start, so nothing moves when it appears.

     Once answered, every other word of the sentence opens a card that says
     what it is (Sentence.svelte, GlossWord.svelte). The answer itself does
     not: its headword is already under the sentence.

     The "?" in the card's corner opens the rule's card (RuleCard.svelte):
     the endings of its case and three real sentences. It opens unasked over
     the first sentence of a rule never met (`first`); opened from "?" on a
     later sentence before answering, it counts as a hint, as "Hint" does.
     A rule with a tip (practice/tips.ts) is met with that instead: an easy
     sentence and a line of rule over the question, the card left shut. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { Collapsible } from 'melt/builders';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PracticeTip from '#lib/PracticeTip.svelte';
	import RuleCard from '#lib/RuleCard.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import Term from '#lib/Term.svelte';
	import Translation from '#lib/Translation.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { HINTS } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { endingRows } from '#lib/practice/endings.ts';
	import { givenIs, type GivenIs } from '#lib/practice/given.ts';
	import { isNumber, meaningOfPoint, ruleOf, type Point } from '#lib/practice/points.ts';
	import {
		asInGap, checkAnswer, climb, cueParts, cut, endingOf, hintStep, isMistaken, noteKey, otherRight, split, struckEnding, type Gap, type Outcome,
		type Step
	} from '#lib/practice/round.ts';
	import { tipFor } from '#lib/practice/tips.ts';
	import type { Typed } from '#lib/review/recall.ts';
	import { bringIntoView } from '#lib/round-layout.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { changeAtCaret, erased, typedOver } from '#lib/type-at-caret.ts';

	let {
		gap,
		point,
		choice,
		first = false,
		result,
		onanswer,
		onnext,
		onresize
	}: {
		gap: Gap;
		point: Point;
		/** The rule is met here for the first time: its card opens over the sentence. */
		first?: boolean;
		/** Answered by choosing among the gap's four forms; otherwise by typing. */
		choice: boolean;
		/** Null until the sentence has been answered. */
		result: { outcome: Outcome; given: string } | null;
		onanswer: (outcome: Outcome, given: string) => void;
		onnext: () => void;
		/** The keyboard was opened or a hint came: the keyboard may stand over the gap or the hint. */
		onresize?: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let parts = $derived(split(gap));
	/** The stretches before and after the gap, each cut where a verb's pattern has its verb, shown in bold. */
	let head = $derived(cueParts(gap, 0, gap.start));
	/** The comma or full stop right after the gap: it stays on the gap's line, where a longer sentence began its second line with ", який". */
	let mark = $derived(/^[^\s\p{L}\p{N}]*/u.exec(parts.after)![0]);
	let tail = $derived(cueParts(gap, gap.start + gap.length + mark.length, gap.uk.length));
	let meaning = $derived(meaningOfPoint(m.practice.meaning, point, settings.lang));
	let right = $derived(plain(gap.answer));
	/** A rule is met with a short tip over its first sentence (tips.ts), and its card stays shut. */
	let tip = $derived(first ? tipFor(point.id, gap.word) : undefined);

	/** The answer as stem and ending: цу́кр + у. */
	let ending = $derived(endingOf(gap));
	/** What is said of the answer's ending once it is given, where anything is. */
	let note = $derived(m.practice.notes[noteKey(point, gap, ending)]);

	/** How many hints are showing (round.ts, `Step`). Choosing has one: the rule, at step 2. */
	let step = $state<Step>(0);
	/** The last typed try that did not do, and what it was. */
	let last = $state<{ given: string; found: Typed } | null>(null);
	let typed = $state('');
	let field: HTMLInputElement | undefined = $state();

	/** The rule's card was opened from "?" before answering: a right answer is then one with help. */
	let peeked = $state(false);

	function peek() {
		if (!result && !first) peeked = true;
	}

	let answers: HTMLElement | undefined = $state();

	/**
	 * What answers the sentence takes the focus: the first of four forms, or
	 * the field. On a phone set to its own keyboard the field would open it
	 * unasked, so the card takes the focus there. Any of them is in the card's
	 * group, which is named by the question, so a screen reader reads it.
	 */
	function toAnswer() {
		const node = choice ? answers?.querySelector('button') : touch && !keyboardOpen ? card : field;
		node?.focus({ preventScroll: true });
	}

	/** As the rule's card closes, back to what answers, unless "?" opened it over four forms. */
	function refocus(): boolean {
		if (result || (choice && !first)) return false;
		toAnswer();
		return true;
	}

	/** What a verb's own rule says of a try it does not allow (читаиш), in place of "wrong ending". */
	let mistaken = $derived(last && isMistaken(gap, last.given) ? m.practice.mistaken[gap.point] : undefined);

	/** The first step's line: the try with its ending struck out (цук~~ор~~), when it was a form of the noun. */
	let struck = $derived(last?.found === 'form' ? struckEnding(last.given, ending) : null);

	/** What the wrong answer is, once the sentence is missed: допомо́гу is the accusative singular. */
	let missed = $derived(result?.outcome === 'missed' ? givenIs(m, gap.readings, result.given) : null);
	/** The other right form that was typed, as the sentence is then shown with its own. */
	let rightToo = $derived(!choice && result && result.outcome !== 'missed' ? otherRight(gap, result.given) : undefined);
	/**
	 * Every such line that could come, for its room to be kept: one can take two
	 * lines on a phone and another one. Chosen, there are three; typed, any form.
	 */
	let couldBe = $derived(
		(choice ? gap.choices : [...new Set(Object.keys(gap.readings ?? {}).map(plain))]).flatMap((form) => givenIs(m, gap.readings, form) ?? [])
	);

	function choose(option: string) {
		if (result) return;
		onanswer(plain(option) === right ? (step || peeked ? 'helped' : 'right') : 'missed', option);
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (result) return;
		// Nothing typed: only once the hints are used up, and then it is shown
		if (!typed.trim()) return void (canShow && onanswer('missed', ''));
		const found = checkAnswer(gap, typed);
		const next = climb(step, found, ending);
		if (next.outcome) return onanswer(next.outcome === 'right' && peeked ? 'helped' : next.outcome, typed);
		// One more hint, and the field waits for another try
		step = next.step;
		last = { given: typed, found };
		field?.select();
		void tick().then(() => onresize?.());
	}

	/**
	 * Every hint is out and the gap is empty: "Check", which has nothing to
	 * check, shows the answer. Whoever did not know it had to type three wrong
	 * words to be told. Shown, it counts as missed, and being shown the answer
	 * mends a miss better than being told only that it was one (Pashler et al. 2005).
	 */
	let canShow = $derived(step === 2 && !typed.trim());

	async function hint() {
		step = choice ? 2 : hintStep(step, ending);
		await tick();
		onresize?.();
		// "Hint" goes once the rule is shown, and the focus with it. While it
		// stays, a phone's own keyboard is not opened, or the question read over
		if (!touch || choice || keyboardOpen || document.activeElement === document.body) toAnswer();
	}

	// The on-screen keyboard's keys, and a real keyboard's through it, type where the caret stands
	const insert = (text: string) =>
		changeAtCaret(field, typed, (now, start, end) => typedOver(now, start, end, text), (now) => (typed = now));
	const backspace = () => changeAtCaret(field, typed, erased, (now) => (typed = now));

	// Focus must not scroll: on a phone the page would jump to the field or to Next
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	const uid = $props.id();

	// A sentence is only ever shown in the browser (the round fetches it), so
	// these are read once, as the card is made, and the first paint is right.
	/** A touch screen: focusing the field there opens the phone's own keyboard. */
	const touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

	// The on-screen keyboard can be put away. Whether it is open is remembered in
	// this browser only; without storage it is open, as it always was.
	const KEYBOARD_KEY = 'nebokrai-practice-keyboard';
	let keyboardOpen = $state(readOpen());

	function readOpen() {
		try {
			return localStorage.getItem(KEYBOARD_KEY) !== '0';
		} catch {
			return true;
		}
	}

	/**
	 * Under a new rule's tip there is no room for the keyboard on most phones:
	 * it hid the gap, or the tip had to scroll away unread. It then stays shut,
	 * for this sentence only, until the gap or "Keyboard" is pressed.
	 */
	let reading = $state(false);

	function write() {
		if (!reading) return;
		reading = false;
		void tick().then(() => onresize?.());
	}

	const keyboard = new Collapsible({
		open: () => keyboardOpen && !reading,
		onOpenChange: (open) => {
			reading = false;
			keyboardOpen = open;
			try {
				localStorage.setItem(KEYBOARD_KEY, open ? '1' : '0');
			} catch {}
			field?.focus({ preventScroll: true });
			void tick().then(() => onresize?.());
		}
	});

	/** Typing with the on-screen keyboard: once answered, the keyboard is out of
	 *  use, and the verdict and the rule take its room instead of the sentence's. */
	let inDock = $derived(!choice && keyboard.open);
	/**
	 * What a wrong try is, where it was a form of the word (as `missed`), while there is another to
	 * make. Not over the on-screen keyboard: on a phone 740px high its two lines
	 * in Ukrainian pushed "Hint" behind the bar.
	 */
	let tried = $derived(last?.found === 'form' && !inDock ? givenIs(m, gap.readings, last.given) : null);
	/**
	 * How much taller than the keyboard the verdict and the rule are in its
	 * room: with a note, a name for the wrong form and a rule of three lines,
	 * 21px in Ukrainian on a phone, and the sentence jumped up by them. It is
	 * taken from the room under the sentence, which is empty by then.
	 */
	let keysHeight = $state(0);
	let panelHeight = $state(0);
	let taller = $derived(result && inDock && keysHeight ? Math.max(0, panelHeight - keysHeight) : 0);

	// A miss is explained at once: under a new rule's tip the verdict and the
	// rule stood behind the bar at the foot, and a phone showed only a red and a
	// green button (at 390 × 664 the verdict began at 493px and the bar at 485)
	let told: HTMLElement | undefined = $state();
	let board: HTMLElement | undefined = $state();
	$effect(() => {
		if (result?.outcome === 'missed' && !inDock) void tick().then(() => bringIntoView(told));
		// In the keyboard's room it stood under the foot of a laptop's screen
		// (1280 × 800: it began at 784px), right or wrong. On a phone that room is
		// the bar at the foot, in view already.
		else if (result && inDock) void tick().then(() => board && getComputedStyle(board.closest('.dock')!).position !== 'sticky' && bringIntoView(board));
	});

	// On a phone the card reaches down to the foot of the screen, so the bar
	// sits under the thumb and the sentence in the middle of what is left.
	// Measured from the top of the page, so it is the same whatever the scroll.
	let card: HTMLElement | undefined = $state();
	let fill = $state(0);

	onMount(() => {
		const narrow = matchMedia('(max-width: 600px)');
		const measure = () => {
			if (!card || !narrow.matches) return void (fill = 0);
			const top = card.getBoundingClientRect().top + scrollY;
			fill = Math.max(0, innerHeight - top - 12);
		};
		measure();
		const cue = card?.querySelector('.cue');
		const dock = card?.querySelector('.dock');
		if (tip && !choice && narrow.matches && cue && dock) {
			reading = cue.getBoundingClientRect().bottom > dock.getBoundingClientRect().top;
		}
		addEventListener('resize', measure);
		return () => removeEventListener('resize', measure);
	});

	// 1 to 4 choose, Enter goes on. Keys are known by their place
	// (KeyboardEvent.code), so they work with a Ukrainian layout switched on.
	function onkeydown(event: KeyboardEvent) {
		// Enter held down on Next would press the first answer of the next
		// sentence, then Next again, through a round that nobody has read. Held on
		// Hint it lands in the empty field, and would ask to be shown the answer
		if (event.repeat && event.key === 'Enter' && event.target instanceof Element && event.target.closest('.card button, [data-practice-field]')) {
			event.preventDefault();
		}
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search or a grammar note is open over the page
		if (target?.closest('[role="dialog"], [role="menu"]')) return;
		if (result) {
			const on = event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space';
			// A focused button or link is pressed by these keys itself. A word of
			// the sentence is focused by pressing it for its card, so Enter still
			// goes on, as the Next button says; Space opens the card again.
			const pressable = target?.closest('button, a, input');
			const word = pressable?.classList.contains('ui-gloss-word') && event.code !== 'Space';
			if (!on || (pressable && !word)) return;
			event.preventDefault();
			onnext();
			return;
		}
		if (!choice || target?.closest('input, textarea, select')) return;
		const option = gap.choices[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (option === undefined) return;
		event.preventDefault();
		choose(option);
	}
</script>

<svelte:window {onkeydown} />

<!-- без (without) → genitive
     Genitive answers кого? чого? -->
{#snippet rule()}
	<div class="rule">
		{#if point.endings}
			<!-- A verb's endings: -ати / -яти, and each ending with who it is for -->
			<p class="takes">
				<b lang="uk">{point.cue}</b>
				<span class="meaning">({meaning})</span>
			</p>
			<p class="persons" lang="uk">
				{#each endingRows(point.id) as { person, stem, ending } (person)}<span>{person} <b>{ending ? (stem ? '-' : '') + ending : `= ${stem}`}</b></span>{/each}
			</p>
		{:else if point.ask}
			<!-- A verb's pattern: дякувати + кому?, its case named under it -->
			<p class="takes">
				<b lang="uk">{ruleOf(point)}</b>
				{#if meaning}<span class="meaning">({meaning})</span>{/if}
			</p>
			{#if point.case}<p class="question"><Term id={point.case} /></p>{/if}
		{:else}
		<p class="takes">
			<b lang="uk">{point.cue}</b>
			{#if meaning}<span class="meaning">({meaning})</span>{/if}
			<Icon name="arrow-right" size={14} />
			{#if point.case}<Term id={point.case} />{/if}
			{#if point.number}{m.practice.ofNumber[point.number]}{/if}
		</p>
		{/if}
		{#if point.case && HINTS[point.case] && !point.ask}
			<p class="question">
				{m.grammar.terms[point.case].name}
				{m.practice.answers}
				<span lang="uk">{HINTS[point.case]}</span>
			</p>
		{/if}
	</div>
{/snippet}

<!-- A stretch of the sentence, its words open to a click once answered (Sentence.svelte); a verb's
     pattern has its verb in bold: *дякую* мамі -->
{#snippet text(words: string)}{#if result}<Sentence text={words} />{:else}{words}{/if}{/snippet}
{#snippet stretch([before, cue, after]: [string, string, string])}{@render text(before)}{#if cue}<b
			>{@render text(cue)}</b
		>{@render text(after)}{/if}{/snippet}

<!-- ✓ Right   екзамен → екзамені; missed, the ending marked: цу́кор → цу́кр[у] -->
{#snippet verdict(result: { outcome: Outcome; given: string })}
	<p class="verdict">
		<Icon name={result.outcome === 'missed' ? 'x' : 'check'} size={18} />
		{result.outcome === 'right' ? m.practice.correct : result.outcome === 'helped' ? m.practice.helped : m.practice.incorrect}
		{#if result.outcome === 'missed' && !choice && result.given}<s class="given" lang="uk">{result.given}</s>{/if}
	</p>
	<p class="answer">
		<Headword text={gap.headword} size="sm" href={wordPath(gap.word)} />
		<Icon name="arrow-right" size={16} />
		{#if result.outcome === 'missed' && ending.ending}
			<span class="marked" lang="uk"><Stressed text={ending.stem} /><span class="end"><Stressed text={ending.ending} /></span></span>
		{:else}
			<Headword text={gap.answer} size="sm" />
		{/if}
	</p>
{/snippet}

<!-- допомо́гу is the accusative singular. -->
{#snippet named({ form, says, who }: GivenIs)}<p class="named"><b lang="uk">{form}</b> {says}{#if who}{' '}<span lang="uk">{who}</span>{/if}.</p>{/snippet}

<!-- The room of the longest such line, unseen -->
{#snippet namedRoom()}{#if couldBe.length}<div class="room">{#each couldBe as each (each.form)}{@render named(each)}{/each}</div>{/if}{/snippet}

<!-- The first step: what to change, цук~~ор~~ → цукр_, under what was wrong
     with the try. `shown` false keeps its room unseen. -->
{#snippet ladder(shown: boolean)}
	<div class="ladder" data-practice-show={shown || undefined}>
		<!-- Only the first step says what was wrong; at the second the rule says the rest -->
		<p class="nudge" class:unseen={shown && step !== 1}>
			{#if !shown}{m.practice.mistaken[gap.point] ?? m.practice.close}
			{:else if last?.found === 'close'}{m.practice.close}
			{:else if last?.found === 'wrong'}{m.practice.notAForm} <b lang="uk">{gap.word}</b>.
			{:else if last}{mistaken ?? m.practice.nudge}{/if}
		</p>
		{#if !shown}{#if !inDock}{@render namedRoom()}{/if}
		{:else if step === 1 && tried}{@render named(tried)}{/if}
		<p class="line" lang="uk">
			{#if struck?.struck}
				<span>{struck.kept}<s class="struck">{struck.struck}</s></span>
				<Icon name="arrow-right" size={14} />
			{/if}
			<span>{plain(ending.stem)}<span class="blank-end" style:--letters={[...plain(ending.ending)].length}></span></span>
		</p>
	</div>
{/snippet}

<!-- Next: in the bar, where the thumb already is -->
{#snippet next(shown: boolean)}
	<button type="button" class="ui-btn ui-btn-primary next" aria-describedby={shown ? `${uid}-told ${uid}-rule` : undefined} onclick={onnext} {@attach shown && focus}>
		{m.practice.next}
		<Icon name="arrow-right" size={18} />
		<kbd class="ui-kbd">Enter</kbd>
	</button>
{/snippet}

<!-- Named by the question, the sentence with its gap said in words, its English
     unless that is hidden, and the word to put in: a screen reader reads them as the focus comes in -->
<div
	class="ui-card card"
	role="group"
	tabindex="-1"
	aria-labelledby="{uid}-ask {uid}-sentence {settings.blur === 'on' ? '' : `${uid}-english`} {uid}-cue"
	aria-describedby={tip ? `${uid}-tip` : undefined}
	bind:this={card}
	style:min-height={fill ? `${fill}px` : undefined}
	{@attach !choice && touch && !keyboardOpen && focus}
>
	<span hidden id="{uid}-sentence" lang="uk">{parts.before}<span lang={settings.lang}>{m.practice.gap}</span>{parts.after}</span>
	<RuleCard {point} {gap} first={first && !tip} onpeek={peek} {refocus} />
	{#if tip}<PracticeTip {...tip} id="{uid}-tip" />{/if}
	<div class="mid">
		<p class="ask" id="{uid}-ask">{choice ? m.practice.ask.choice : m.practice.ask.type}</p>

		<div class="shown">
			<p class="sentence" lang="uk">
				{@render stretch(head)}<span class="kept">{#if result}<b class="filled" data-outcome={result.outcome}
						>{#if result.outcome === 'missed' && ending.ending}{@const word = cut(parts.word, ending.letters)}{word.stem}<span
								class="end">{word.ending}</span
							>{:else}{parts.word}{/if}</b
					>{:else if choice}<span class="blank" style:--letters={gap.length}><span class="ui-sr-only" lang={settings.lang}>{m.practice.yourAnswer}</span></span
					>{:else}<input
						bind:this={field}
						bind:value={typed}
						class="blank field"
						data-practice-field
						onclick={write}
						style:--letters={Math.max(gap.length, [...typed].length + 1)}
						type="text"
						form="practice-answer"
						aria-label={m.practice.yourAnswer}
						autocomplete="off"
						autocapitalize="off"
						autocorrect="off"
						spellcheck="false"
						maxlength="60"
						inputmode={keyboardOpen ? 'none' : undefined}
						{@attach (!touch || keyboardOpen) && focus}
					/>{/if}{mark}</span>{@render stretch(tail)}
			</p>
			<div class="english" lang="en" id="{uid}-english"><Translation text={gap.en} /></div>
			<p class="cue" id="{uid}-cue" data-practice-show>
				<Headword text={gap.headword} size="sm" />
				{#if gap.number === 'plural' && !isNumber(point) && !point.endings}<span class="ui-badge">{m.practice.plural}</span>{/if}
			</p>
		</div>

		<!-- What answering tells, on a grey ground once the answer had to be given -->
		<div class="after" class:shown-answer={result?.outcome === 'missed' && !inDock} style:margin-bottom={taller ? `-${taller}px` : undefined} bind:this={told}>
			<!-- One place for the first step's line while typing and then the
			     verdict, kept unseen until either is there. Typing with the
			     on-screen keyboard, the verdict comes in the keyboard's place. -->
			<!-- A hint is announced, as the focus stays in the field; the verdict is
			     not, as Next takes the focus and is described by it -->
			<div class="slot outcome" data-outcome={result?.outcome} role={result ? undefined : 'status'}>
				{#if result && !inDock}
					<div class="told" id="{uid}-told">
						{@render verdict(result)}
						{#if missed}{@render named(missed)}{:else if rightToo}{@render named({ form: rightToo, says: m.practice.rightToo })}{/if}
						<!-- Once missed, what is said of the answer's ending -->
						{#if result.outcome === 'missed' && note}<p class="note">{note}</p>{/if}
					</div>
				{:else if !result && !choice && (step === 1 || (step === 2 && ending.ending))}
					{@render ladder(true)}
				{/if}
				<div class="ghost" aria-hidden="true" inert>
					{#if !inDock}
						<!-- The verdict's shape, naming the headword twice rather than the answer -->
						<div class="told">
							<p class="verdict"><Icon name="check" size={18} />{m.practice.correct}</p>
							<p class="answer">
								<Headword text={gap.headword} size="sm" />
								<Icon name="arrow-right" size={16} />
								<Headword text={gap.headword} size="sm" />
							</p>
							{@render namedRoom()}
							{#if note}<p class="note">{note}</p>{/if}
						</div>
					{/if}
					{#if !choice}{@render ladder(false)}{/if}
				</div>
			</div>

			<div class="help" class:spent={result && inDock} inert={result !== null && inDock}>
				<!-- "Hint" and the rule share one place, as tall as the rule -->
				<div class="slot">
					<div role={result ? undefined : 'status'} data-practice-show={(step >= 2 && !result) || undefined} id={result && !inDock ? `${uid}-rule` : undefined}>
						{#if step >= 2 || (result && !inDock)}{@render rule()}{/if}
					</div>
					{#if step < 2 && !(result && !inDock)}
						<button type="button" class="link" onclick={hint}>{!choice ? m.practice.hintMore : point.endings ? m.practice.hintEndings : m.practice.hint}</button>
						<div class="ghost" aria-hidden="true" inert>{@render rule()}</div>
					{/if}
				</div>
			</div>
		</div>
	</div>

	<div class="dock" data-practice-dock>
		{#if choice}
			<div class="go">
				{#if result}{@render next(true)}{:else}<div class="ghost" aria-hidden="true" inert>{@render next(false)}</div>{/if}
			</div>
			<div class="choices" bind:this={answers}>
				{#each gap.choices as option, i (option)}
					<button
						type="button"
						class="ui-btn option"
						lang="uk"
						data-is={result ? (plain(option) === right ? 'right' : option === result.given ? 'wrong' : undefined) : undefined}
						disabled={result !== null}
						onclick={() => choose(option)}
						{@attach i === 0 && !result && focus}
					>
						<kbd class="ui-kbd">{i + 1}</kbd>
						<span><Stressed text={asInGap(gap, option)} /></span>
					</button>
				{/each}
			</div>
		{:else}
			<form id="practice-answer" class="actions" onsubmit={submit}>
				{#if result}
					{@render next(true)}
				{:else}
					<button type="submit" class="ui-btn ui-btn-primary next" disabled={!typed.trim() && !canShow}>{canShow ? m.practice.showAnswer : m.practice.check}</button>
				{/if}
				<button {...keyboard.trigger} type="button" class="ui-btn keys-toggle" title={m.keyboard.toggle}>
					<Icon name="keyboard" size={20} />
					{m.practice.keyboard}
					<span class="turn" class:open={keyboard.open}><Icon name="chevron-right" size={16} /></span>
				</button>
			</form>
			<!-- The keyboard, and once answered the verdict and the rule in its room -->
			<div class="board" bind:this={board}>
				<div {...keyboard.content} class="keys-board" class:spent={result} inert={result !== null} bind:offsetHeight={keysHeight}>
					{#if keyboard.open}
						<UkrainianKeyboard id="practice-keyboard" input={field} oninsert={insert} onbackspace={backspace} onstress={() => {}} />
					{/if}
				</div>
				{#if inDock && result}
					<div class="outcome panel" data-outcome={result.outcome} id="{uid}-told" bind:offsetHeight={panelHeight}>
						{@render verdict(result)}
						{#if missed}{@render named(missed)}{:else if rightToo}{@render named({ form: rightToo, says: m.practice.rightToo })}{/if}
						{#if result.outcome === 'missed' && note}<p class="note">{note}</p>{/if}
						{@render rule()}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>

<p class="under">
	{#if choice}<span class="keys" class:spent={result}>{m.practice.keys}</span>{/if}
	<!-- The sentence's licence asks for its author's credit: the link leads to it -->
	<!-- A number's sentence is made here, not taken from Tatoeba: there is no one to credit -->
	{#if gap.tatoeba_id}
		<a class="credit" href="https://tatoeba.org/sentences/show/{gap.tatoeba_id}">Tatoeba #{gap.tatoeba_id}{#if gap.adapted}, {m.word.adapted}{/if}</a>
	{/if}
</p>

<style>
	/* Focused by the page, never by Tab: no ring round the whole card */
	.card:focus {
		outline: none;
	}

	.card {
		/* The rule's "?" sits in its top corner (RuleCard.svelte) */
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		padding: 1.5rem 1.25rem;
		animation: come-up 0.24s ease-out both;
	}

	@keyframes come-up {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card {
			animation: none;
		}
	}

	p {
		margin: 0;
	}

	/* The sentence and what is said about it, in the middle of the free room */
	.mid {
		display: grid;
		flex: 1;
		align-content: center;
		justify-items: center;
		gap: 0.9rem;
		text-align: center;
	}

	.ask {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shown {
		display: grid;
		justify-items: center;
		gap: 0.45rem;
	}

	.sentence {
		font-family: var(--font-headword);
		font-size: var(--headword-md);
		font-weight: 600;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.kept {
		white-space: nowrap;
	}

	/* The gap: a rule to write on, about as long as the word it stands for,
	   so that a long word is not guessed from a short line or the other way */
	.blank {
		display: inline-block;
		width: calc(clamp(4, var(--letters), 9) * 0.62em);
		margin-inline: 0.1em;
		border-bottom: 2px solid var(--flag-line);
		vertical-align: baseline;
	}

	/* Typing: the gap itself is the field, in the sentence's own letters */
	.field {
		max-width: 100%;
		padding: 0;
		border: 0;
		border-bottom: 2px solid var(--flag-line);
		/* The soft flag fill, so the gap reads as a field */
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		color: var(--ink);
		font: inherit;
		line-height: 1.2;
		text-align: center;
		caret-color: var(--ink);
	}

	.field:focus-visible {
		outline: none;
		border-bottom-color: var(--accent);
	}

	.filled {
		padding: 0 0.2em;
		border-radius: var(--radius-sm);
		background: var(--right-soft);
		color: var(--right);
		font-weight: 800;
	}

	.filled[data-outcome='missed'] {
		background: none;
		color: inherit;
		box-shadow: inset 0 -2px 0 var(--stress);
	}

	.english {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.cue {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		margin-top: 0.35rem;
	}

	/* Kept in place, unseen, until it is needed */
	.ghost {
		display: contents;
		visibility: hidden;
	}

	.spent {
		visibility: hidden;
	}

	.unseen {
		visibility: hidden;
	}

	/* The verdict and the rule, on a grey ground once the answer had to be
	   given; the padding is there from the start, so the ground comes in
	   without moving anything */
	.after {
		display: grid;
		justify-items: center;
		gap: 0.9rem;
		width: min(100%, 26rem);
		padding: 0.6rem 1rem;
		border-radius: var(--radius-md);
	}

	.after.shown-answer {
		background: var(--surface-2);
	}

	.outcome,
	.told {
		display: grid;
		justify-items: center;
		gap: 0.35rem;
	}

	/* The first step: цук~~ор~~ → цукр_ */
	.ladder {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
	}

	.line {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: center;
		gap: 0.4rem;
		color: var(--ink);
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 700;
	}

	.line :global(svg) {
		align-self: center;
		color: var(--muted);
	}

	.struck {
		color: var(--stress);
		text-decoration-thickness: 2px;
	}

	/* The ending to write, as long as it is: a rule like the gap's own */
	.blank-end {
		display: inline-block;
		width: calc(max(1, var(--letters)) * 0.6em);
		margin-left: 0.05em;
		border-bottom: 2px solid var(--flag-line);
	}

	/* The answer's ending, once given: in the sentence and after the arrow */
	.end {
		color: var(--accent);
		box-shadow: inset 0 -2px 0 var(--flag-line);
	}

	.marked {
		color: var(--ink);
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
		line-height: 1.2;
	}

	.note {
		max-width: 22rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
		line-height: 1.4;
	}

	.named {
		max-width: 22rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
		line-height: 1.4;
		text-wrap: balance;
	}

	.named b {
		color: var(--ink);
	}

	/* All in one cell, so it is as tall as the tallest */
	.room {
		display: grid;
		justify-items: center;
	}

	.room > :global(*) {
		grid-area: 1 / 1;
	}

	.verdict {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--right);
		font-weight: 700;
	}

	.outcome[data-outcome='missed'] .verdict {
		color: var(--stress);
	}

	.given {
		color: var(--stress);
		font-family: var(--font-headword);
	}

	.answer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 0.5rem;
		color: var(--muted);
	}

	.help {
		display: grid;
		justify-items: center;
		gap: 0.5rem;
	}

	/* The link and the unseen rule in one cell, as tall as the rule */
	.slot {
		display: grid;
		/* The link at the top, right under the word: the room below it is only kept */
		place-items: start center;
	}

	.slot > :global(*),
	.slot > .ghost > :global(*) {
		grid-area: 1 / 1;
	}

	.rule {
		display: grid;
		justify-items: center;
		gap: 0.15rem;
		font-size: var(--text-sm);
	}

	.takes {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.15rem 0.4rem;
		font-weight: 700;
	}

	.takes b {
		font-family: var(--font-headword);
		font-weight: 800;
	}

	.meaning,
	.question {
		color: var(--ink-2);
		font-weight: 400;
	}

	/* я -ю  ти -єш  він, вона -є: each kept whole as the line wraps */
	.persons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.1rem 0.75rem;
		color: var(--ink-2);
	}

	.persons span {
		white-space: nowrap;
	}

	.persons b {
		color: var(--ink);
	}

	.nudge {
		color: var(--ink);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		cursor: pointer;
	}

	/* What answers, and then Next */
	.dock {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
	}

	.go {
		display: grid;
		width: min(100%, 26rem);
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
		width: min(100%, 26rem);
	}

	.option {
		position: relative;
		justify-content: center;
		min-height: 3.25rem;
		padding: 0.6rem 2rem;
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.option kbd {
		position: absolute;
		top: 50%;
		left: 0.6rem;
		transform: translateY(-50%);
	}

	/* Answered: the right choice stays in full, the wrong one pressed is struck out */
	.option:disabled {
		opacity: 1;
		color: var(--muted);
		cursor: default;
	}

	.option[data-is='right'] {
		border-color: var(--right);
		background: var(--right-soft);
		color: var(--right);
	}

	.option[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
	}

	.actions {
		display: flex;
		gap: 0.5rem;
		width: min(100%, 26rem);
	}

	.next {
		flex: 1;
		justify-content: center;
		gap: 0.4rem;
		min-height: 2.9rem;
	}

	.keys-toggle {
		gap: 0.35rem;
		color: var(--ink-2);
	}

	.turn {
		display: inline-flex;
		transform: rotate(-90deg);
		transition: transform 0.15s;
	}

	.turn.open {
		transform: rotate(90deg);
	}

	/* The keyboard and the answer's panel in one cell, as tall as the keyboard */
	.board {
		display: grid;
		width: 100%;
	}

	.board > * {
		grid-area: 1 / 1;
	}

	/* Its own height, for the panel's to be held against (`taller`) */
	.keys-board {
		align-self: start;
	}

	.panel {
		align-content: center;
		padding: 0.5rem 1rem;
		border-radius: var(--radius-md);
		background: var(--surface-2);
		text-align: center;
	}

	.panel .named {
		max-width: none;
	}

	.under {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 1rem;
		color: var(--on-page);
		font-size: var(--text-sm);
		text-align: center;
	}

	.credit {
		/* 24px high, enough for a thumb */
		padding-block: 0.2rem;
		color: inherit;
	}

	/* A phone (the width app.css narrows the page's gutter at): the sentence
	   gets two lines' room, and the bar runs the screen's full width at the
	   foot of the card, staying in sight */
	@media (max-width: 600px) {
		.card {
			padding: 1rem 1rem 0;
		}

		.sentence {
			min-height: calc(2 * 1.5em);
		}

		.dock {
			position: sticky;
			bottom: 0;
			/* Out over the card's padding and border and the page's gutter
			   (.ui-page in app.css), to the screen's edges */
			margin-inline: calc(-1rem - 1px - 0.75rem);
			padding: 0.6rem 0.75rem calc(0.6rem + env(safe-area-inset-bottom));
			border-top: 1px solid var(--border);
			background: var(--surface);
		}

		/* The keys as wide as the screen, as a phone's own keyboard */
		.board {
			justify-self: stretch;
			width: auto;
			margin-inline: -0.6rem;
		}
	}

	/* No keyboard to press 1 to 4 or Enter on */
	@media (hover: none) {
		.keys,
		kbd {
			display: none;
		}

		.option {
			padding-inline: 0.75rem;
		}
	}
</style>
