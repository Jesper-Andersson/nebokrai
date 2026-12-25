<!-- Hearing oneself beside the speaker: the learner records the word, and the
     speaker's recording and their own are played in turn. It opens under the
     headword of a word that has a person's recording (/word).

       Listen to the speaker, then record yourself saying it. …
       [mic Record]  [speaker Speaker]
       then: Is your stress on the same syllable? …
       [mic Record again]  [Speaker]  [You]  [Play both]

     Nothing is scored. Automatic scoring needs a speech service that hears
     the visitor. And comparing by ear has a known weak side, which is why the
     panel says what to listen for: 134 students' ratings of their own accent
     had next to nothing to do with listeners' (r = .06, Trofimovich et al.
     2016), and 169 learners of German became easier to understand with a
     teacher's comments than by listening to recordings alone (Dlaska and
     Krekeler 2013). The hint names what the headword already shows, its stress;
     that naming it helps is the site's own guess.

     The recording lives in this component and goes with it (record.ts). -->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { recorder, type Refusal } from '#lib/record.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { useSettings } from '#lib/settings.ts';
	import { syllables } from '#lib/stress.ts';
	import { takeTurn } from '#lib/turn.ts';

	let { headword, url }: { headword: string; /** The speaker's recording */ url: string } = $props();

	const settings = useSettings();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	const mic = recorder();
	// The headword's own button sounds in place of these, also between the two of "Play both"
	const player = wordPlayer(() => radio.duck(), () => new Audio(), () => {
		clearTimeout(timer);
		sounding = null;
	});

	let phase = $state<'idle' | 'asking' | 'speaking'>('idle');
	let trouble = $state<Refusal | 'silent' | null>(null);
	/** The learner's recording, as an address in the page's memory. */
	let mine = $state<string | null>(null);
	let sounding = $state<'speaker' | 'you' | null>(null);

	/** Between the two, so that the ear hears where one ends. */
	const BETWEEN_MS = 400;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function hush() {
		clearTimeout(timer);
		player.stop();
		sounding = null;
	}

	function forget() {
		if (mine) URL.revokeObjectURL(mine);
		mine = null;
	}

	onDestroy(() => {
		mic.cancel();
		hush();
		forget();
	});

	async function hear(whose: 'speaker' | 'you', then: () => void = () => {}) {
		hush();
		trouble = null;
		sounding = whose;
		const played = await player.play(whose === 'speaker' ? url : mine!, () => {
			sounding = null;
			then();
		});
		// Cut short by the next press, which has already said what sounds now
		if (played === 'playing' || played === 'stopped') return;
		sounding = null;
		trouble = 'silent';
	}

	const hearBoth = () => hear('speaker', () => (timer = setTimeout(() => hear('you'), BETWEEN_MS)));

	async function record() {
		if (phase !== 'idle') {
			mic.stop();
			return;
		}
		hush();
		// Safari plays later without a press only what was made ready during one
		player.ready();
		// Turned down it would still be heard in the recording
		if (radio.on) radio.stop();
		trouble = null;
		phase = 'asking';
		// The headword still sounding would be in the recording. Played after this, it calls the take off
		takeTurn(() => mic.cancel());
		const take = await mic.record(() => (phase = 'speaking'));
		phase = 'idle';
		if (take instanceof Blob) {
			forget();
			mine = URL.createObjectURL(take);
			await hearBoth();
		} else {
			trouble = take;
		}
	}
</script>

{#snippet listen(whose: 'speaker' | 'you', label: string)}
	<button
		type="button"
		class={['ui-btn', { sounding: sounding === whose }]}
		disabled={phase !== 'idle'}
		onclick={() => hear(whose)}
	>
		<Icon name="speaker" size={16} />{label}
	</button>
{/snippet}

<section class="record" aria-label={m.record.toggle}>
	<p class="say">{mine ? (syllables(headword) > 1 ? m.record.compareStress : m.record.compareSounds) : m.record.how}</p>
	<div class="buttons">
		<!-- One button through all of it, so that the focus stays on it -->
		<button type="button" class={['ui-btn', { 'ui-btn-primary': !mine || phase !== 'idle' }]} onclick={record}>
			<Icon name={phase === 'idle' ? 'mic' : 'stop'} size={16} />
			{phase !== 'idle' ? m.record.stop : mine ? m.record.again : m.record.start}
		</button>
		{@render listen('speaker', m.record.speaker)}
		{#if mine}
			{@render listen('you', m.record.you)}
			<button type="button" class="ui-btn" disabled={phase !== 'idle'} onclick={hearBoth}>
				<Icon name="play" size={16} />{m.record.both}
			</button>
		{/if}
	</div>
	<!-- Always there, so that a screen reader is told when its words change -->
	<p class="status" class:trouble={trouble !== null} role="status">
		{#if phase === 'asking'}{m.record.asking}
		{:else if phase === 'speaking'}<span class="dot"></span>{m.record.speak}
		{:else if trouble}{m.record[trouble]}{/if}
	</p>
</section>

<style>
	.record {
		margin-top: 0.9rem;
		padding: 0.9rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}

	p {
		margin: 0;
	}

	.say {
		max-width: 38rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
		margin-top: 0.75rem;
	}

	.buttons .ui-btn {
		min-height: 2.75rem;
	}

	.sounding {
		border-color: var(--accent);
		background: var(--accent-soft);
		color: var(--accent);
	}

	.status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* Takes no room while it is empty, but is not hidden: a screen reader may
	   miss the first words of a line that appears along with them */
	.status:not(:empty) {
		margin-top: 0.75rem;
	}

	.trouble {
		color: var(--stress);
	}

	.dot {
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 50%;
		background: var(--stress);
	}

	@media (prefers-reduced-motion: no-preference) {
		.dot {
			animation: listening 1s ease-in-out infinite alternate;
		}
	}

	@keyframes listening {
		to {
			opacity: 0.3;
		}
	}
</style>
