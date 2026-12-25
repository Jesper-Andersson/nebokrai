<!-- /your-name: how a first name is written in Ukrainian, and how its bearer
     is called or greeted:

       Your first name  [ John        ] [Show]

       Джон  🔊
       Dzhon
       To greet you   Приві́т, Джо́не!  🔊
       Ukrainian name of the same origin: Іва́н, and to call him Іва́не!

     The name never leaves the browser (name/lookup.ts); the privacy page says
     so, and has to stay true. So the field has no `name`, or a press of Show
     before the page is live would put it in the address; no link here carries
     it; and it is read aloud only by a voice kept on the device, because some
     browsers' voices send the text away. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { casePath } from '#lib/grammar.ts';
	import { introPath } from '#lib/practice/intros.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { latin } from '#lib/latin.ts';
	import { linkTo } from '#lib/link.ts';
	import { answerFor, lookUp, type Answer, type Spelt } from '#lib/name/lookup.ts';
	import { NAMES } from '#lib/name/names.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import { deviceVoice, speak, type Ended } from '#lib/speak.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { unstressed } from '#lib/stress.ts';

	const settings = useSettings();
	const radio = useRadio();
	const tellSilent = useTellSilent();
	let m = $derived(messagesFor(settings.lang));

	let typed = $state('');
	let answer = $state.raw<Answer | null>(null);
	let field = $state<HTMLInputElement>();
	let result = $state<HTMLElement>();
	let problem = $derived(answer?.kind === 'empty' ? m.yourName.empty : null);

	/** Кріс is "Крі́се! · Кріс!" */
	const callsOf = (name: Spelt) => [...new Set(name.calls.flatMap((each) => each.forms))].map((form) => `${form}!`).join(' · ');
	/** Plain text, not a Headword each: 350 of those made the page three times as heavy. */
	const all = NAMES.map((name) => {
		const [first] = answerFor(name).spellings;
		return { latin: name.latin.join(', '), uk: first.uk, call: callsOf(first) };
	});

	async function show(event: SubmitEvent) {
		event.preventDefault();
		hush();
		answer = lookUp(typed);
		await tick();
		if (answer.kind === 'empty') field?.focus();
		// Read out by a screen reader, and on a phone the keyboard goes away
		else result?.focus();
	}

	let voice = $state.raw<SpeechSynthesisVoice | null>(null);
	let hush = () => {};
	onMount(() => {
		// Chrome's list of voices is empty at first and is filled in a moment later
		const look = () => (voice = deviceVoice());
		look();
		const voices = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
		voices?.addEventListener?.('voiceschanged', look);
		return () => {
			voices?.removeEventListener?.('voiceschanged', look);
			hush();
		};
	});

	function hear(text: string) {
		hush();
		const unduck = radio.duck();
		const ended = (how: Ended) => {
			unduck();
			tellSilent(how);
		};
		hush = speak(unstressed(text), ended, voice);
	}

	const greeting = (form: string) => `Приві́т, ${form}!`;
</script>

{#snippet sound(text: string)}
	{#if voice}
		<button type="button" class="ui-icon-btn" aria-label={m.yourName.hear(unstressed(text))} onclick={() => hear(text)}>
			<Icon name="speaker" size={18} />
		</button>
	{/if}
{/snippet}

{#snippet named(name: Spelt)}
	<div class="name">
		<Headword text={name.uk} size="lg" />
		{@render sound(name.uk)}
	</div>
	<p class="latin">{latin(name.uk)}</p>
	<dl>
		{#each name.calls as each (each.of)}
			<div>
				<dt>{each.of ? m.yourName.greetOf[each.of] : m.yourName.greet}</dt>
				{#each each.forms as form (form)}
					<dd>
						<Headword text={greeting(form)} size="sm" />
						{@render sound(greeting(form))}
						<span class="latin">{latin(greeting(form))}</span>
					</dd>
				{/each}
				{#if each.forms.length > 1}<dd class="note">{m.yourName.bothForms}</dd>
				{:else if each.same}<dd class="note">{m.yourName.same}</dd>{/if}
			</div>
		{/each}
	</dl>
{/snippet}

<!-- Кріс → Крі́се! · Кріс! -->
{#snippet short(name: Spelt)}
	<span class="short" lang="uk"><Headword text={name.uk} size="sm" /> <Icon name="arrow-right" size={14} /> {callsOf(name)}</span>
{/snippet}

<PageMeta title="{m.meta.title.yourName} · {m.meta.site}" description={m.meta.yourName} />

<div class="ui-page page">
	<h1 class="ui-title">{m.pageTitle['your-name']}</h1>
	<p class="lead">{m.yourName.lead}</p>

	<form onsubmit={show}>
		<label for="your-name">{m.yourName.label}</label>
		<div class="ask">
			<input
				id="your-name"
				class="ui-field"
				type="text"
				autocomplete="given-name"
				autocapitalize="words"
				spellcheck="false"
				maxlength="60"
				aria-describedby="your-name-private{problem ? ' your-name-problem' : ''}"
				aria-invalid={problem ? 'true' : undefined}
				bind:this={field}
				bind:value={typed}
			/>
			<button type="submit" class="ui-btn ui-btn-primary">{m.yourName.go}</button>
		</div>
		{#if problem}<p class="problem" id="your-name-problem" role="alert">{problem}</p>{/if}
		<p class="small" id="your-name-private">{m.yourName.private}</p>
	</form>

	{#if answer && answer.kind !== 'empty'}
		<section class="results" tabindex="-1" aria-label={m.yourName.result} bind:this={result}>
			{#if answer.kind === 'listed'}
				{#each answer.found as found, i (i)}
					{@const [usual, ...others] = found.spellings}
					<div class="ui-card result">
						{#if answer.found.length > 1 && found.of !== 'mf'}<p class="ui-label">{m.yourName.nameOf[found.of]}</p>{/if}
						{@render named(usual)}
						{#if others.length}
							<div class="more">
								<h2 class="ui-label">{m.yourName.others}</h2>
								<ul>{#each others as other (other.uk)}<li>{@render short(other)}</li>{/each}</ul>
								<p class="note">{m.yourName.othersNote}</p>
							</div>
						{/if}
						{#if found.kin}
							<div class="more">
								<h2 class="ui-label">{m.yourName.kin}</h2>
								<p>{@render short(found.kin)}</p>
								<p class="note">{m.yourName.kinNote}</p>
							</div>
						{/if}
					</div>
				{/each}
			{:else if answer.kind === 'rule'}
				<div class="ui-card result">
					{@render named(answer.name)}
					<p class="note">{m.yourName.byRule}</p>
				</div>
			{:else}
				<div class="ui-card result">
					<p><b>{m.yourName.unknown}</b></p>
					<p>{m.yourName.unknownHelp} <a href={linkTo('/alphabet')}>{m.yourName.alphabet}</a></p>
				</div>
			{/if}
		</section>
	{/if}

	<p class="small"><Mixed text={m.yourName.why} /> <a href={linkTo(casePath('vocative'))}>{m.yourName.vocative}</a> · <a href={linkTo(introPath('calling-people'))}>{m.yourName.practise}</a></p>

	<details class="ui-card all">
		<summary>{m.yourName.all(all.length)}</summary>
		<ul>
			{#each all as each, i (i)}
				<li><span lang="en">{each.latin}</span> <b lang="uk">{each.uk}</b> <span lang="uk">{each.call}</span></li>
			{/each}
		</ul>
	</details>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-stack);
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	p,
	h2,
	ul,
	dl,
	dd {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.lead {
		color: var(--on-page);
		font-size: var(--text-lg);
	}

	form {
		display: grid;
		gap: var(--gap-inline);
	}

	label {
		font-weight: 600;
	}

	.ask {
		display: flex;
		gap: var(--gap-inline);
	}

	input {
		flex: 1;
		min-width: 0;
		/* 16px or more: a smaller field makes an iPhone zoom in on it */
		font-size: var(--text-lg);
	}

	/* On the page and not on a card: full ink over a background photo */
	.small {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.problem {
		color: var(--stress);
		font-size: var(--text-sm);
	}

	.results {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-stack);
	}

	/* Focused by the page itself, to be read out; it is nothing to press */
	.results:focus {
		outline: none;
	}

	.result {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-inline);
		padding: 1.25rem;
		/* A long name is set as large as fits (Headword.svelte) */
		container-type: inline-size;
	}

	.name,
	dd {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--gap-inline);
	}

	.name {
		flex-wrap: nowrap;
	}

	.latin,
	.note,
	dt {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	dl {
		display: grid;
		gap: var(--gap-stack);
		margin-top: var(--gap-inline);
	}

	.more {
		display: grid;
		gap: var(--gap-tight);
		margin-top: var(--gap-inline);
		padding-top: var(--gap-stack);
		border-top: 1px solid var(--border);
	}

	.short {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.4rem;
	}

	.short :global(svg) {
		flex: none;
		color: var(--muted);
	}

	a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	summary {
		padding: 0.8rem 1.25rem;
		font-weight: 600;
		cursor: pointer;
	}

	.all ul {
		padding: 0 1.25rem 0.5rem;
	}

	.all li {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: baseline;
		gap: 0 0.75rem;
		padding-block: 0.45rem;
		border-top: 1px solid var(--border);
		overflow-wrap: anywhere;
	}

	@media (max-width: 600px) {
		.result {
			padding: 1rem;
		}

		.all summary {
			padding-inline: 1rem;
		}

		.all ul {
			padding-inline: 1rem;
		}
	}
</style>
