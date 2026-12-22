<!-- The box on the practice page that makes a homework link of a lesson
     (practice/homework.ts): the whole lesson or one of its rules, answered by
     choosing or by typing. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { homeworkPath, newSet } from '#lib/practice/homework.ts';
	import { homeworkName } from '#lib/practice/homework-name.ts';
	import { ruleOf, type Point } from '#lib/practice/points.ts';
	import { useSettings } from '#lib/settings.ts';
	import { byShareSheet, passOn } from '#lib/share.ts';
	import { useToasts } from '#lib/toasts.ts';

	let { lesson, points, onclose }: { lesson: string; points: readonly Point[]; onclose: () => void } = $props();

	const settings = useSettings();
	const toaster = useToasts();
	const uid = $props.id();
	let m = $derived(messagesFor(settings.lang));

	// The box opens at a press, so this never runs on the server
	const sheet = byShareSheet();
	/** A choice between verbs is always chosen (PracticeVerb.svelte), so there is nothing to set. */
	let canType = $derived(points.some((point) => !point.verbs));
	let rule = $state('');
	let typing = $state(false);
	let set = $state(newSet(Math.random));
	let homework = $derived({ lesson, rule: rule || undefined, set, typing: typing && canType });
	// Without the language of whoever makes it: a teacher who reads the site in Ukrainian has students who don't
	let link = $derived(location.origin + homeworkPath(homework));
	let field: HTMLInputElement | undefined = $state();

	async function pass() {
		const done = await passOn(link, `${homeworkName(homework, settings.lang)} · ${m.meta.site}`);
		if (done) toaster.addToast({ data: { title: m.toast[done] } });
		if (done === 'notCopied') field?.select();
	}
</script>

<section class="box" aria-labelledby="{uid}-title">
	<h3 id="{uid}-title" tabindex="-1" {@attach (heading) => heading.focus()}>{m.practice.homework.title}</h3>
	<p>{m.practice.homework.about}</p>
	<div class="choices">
		{#if points.length > 1}
			<label>
				<span>{m.practice.homework.on}</span>
				<select class="ui-field" bind:value={rule}>
					<option value="">{m.practice.homework.whole}</option>
					{#each points as point (point.id)}<option value={point.id} lang="uk">{ruleOf(point)}</option>{/each}
				</select>
			</label>
		{/if}
		{#if canType}
			<label>
				<span>{m.practice.answerLabel}</span>
				<select class="ui-field" bind:value={typing}>
					<option value={false}>{m.practice.answer.choice}</option>
					<option value={true}>{m.practice.answer.type}</option>
				</select>
			</label>
		{/if}
	</div>
	<input class="ui-field" type="text" readonly aria-label={m.practice.homework.link} value={link} bind:this={field} onfocus={() => field?.select()} />
	<p class="note">{m.practice.homework.lasts}</p>
	<div class="buttons">
		<button type="button" class="ui-btn ui-btn-primary" onclick={pass}>
			<Icon name="share" size={16} /> {sheet ? m.lists.sendLink : m.lists.copyLink}
		</button>
		<button type="button" class="ui-btn" onclick={() => (set = newSet(Math.random))}>{m.practice.homework.other}</button>
		<a class="ui-btn" href={linkTo(homeworkPath(homework))}>{m.practice.homework.open}</a>
		<button type="button" class="ui-btn" onclick={onclose}>{m.lists.shareDone}</button>
	</div>
</section>

<style>
	.box {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6rem;
		margin-block: 0.25rem 0.75rem;
	}

	h3,
	p {
		margin: 0;
	}

	h3 {
		font-family: var(--font-heading);
		font-size: var(--text-md);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h3:focus {
		outline: none;
	}

	p {
		color: var(--ink-2);
	}

	.note {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.choices,
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	label {
		display: grid;
		gap: 0.2rem;
		font-size: var(--text-sm);
	}

	input {
		width: 100%;
		text-overflow: ellipsis;
	}
</style>
