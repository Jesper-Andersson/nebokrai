<!-- The end of a homework (practice/homework.ts): every sentence with the answer
     given, the right one where it was another, and a button that passes the
     whole on as a text to the teacher. The site keeps none of it, and says so:
     the student has to send it before leaving the page. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { homeworkPath, resultText, type Homework, type Line } from '#lib/practice/homework.ts';
	import { homeworkName } from '#lib/practice/homework-name.ts';
	import { useSettings } from '#lib/settings.ts';
	import { byShareSheet, passOnText } from '#lib/share.ts';
	import { useToasts } from '#lib/toasts.ts';

	let { homework, lines, score }: { homework: Homework; lines: readonly Line[]; score: string } = $props();

	const settings = useSettings();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));
	// The end of a round is never drawn on the server
	const sheet = byShareSheet();
	const day = new Date();

	let title = $derived(
		`${homeworkName(homework, settings.lang)} · ${new Intl.DateTimeFormat(settings.lang === 'uk' ? 'uk' : 'en-GB', { dateStyle: 'long' }).format(day)}`
	);
	let text = $derived(resultText({
		title: `${m.meta.site} · ${title}`, score, helped: m.practice.homework.helped, lines,
		link: location.origin + homeworkPath(homework)
	}));
	/** Shown to be copied by hand where the browser forbids the button. */
	let byHand = $state(false);

	async function pass() {
		const done = await passOnText(text);
		if (done) toaster.addToast({ data: { title: done === 'copied' ? m.practice.homework.copied : m.practice.homework.notCopied } });
		byHand = done === 'notCopied';
	}
</script>

<div class="result">
	<p class="title">{title}</p>
	<ol>
		{#each lines as { sentence, given, right, outcome }, i (i)}
			<li class:missed={right !== null}>
				<span lang="uk">{sentence}</span>
				<span class="answer">
					<span class="mark"><Icon name={right === null ? 'check' : 'x'} size={16} /></span>
					<span class="ui-sr-only">{right === null ? m.practice.homework.right : m.practice.homework.wrong}</span>
					<b lang="uk">{given}</b>
					{#if right !== null}<Icon name="arrow-right" size={14} /> <b lang="uk">{right}</b>{/if}
					{#if outcome === 'helped'}<small>{m.practice.homework.helped}</small>{/if}
				</span>
			</li>
		{/each}
	</ol>
	<p class="note">{m.practice.homework.send}</p>
	<button type="button" class="ui-btn ui-btn-primary" onclick={pass}>
		<Icon name="share" size={16} /> {sheet ? m.practice.homework.sendResult : m.practice.homework.copyResult}
	</button>
	{#if byHand}
		<textarea class="ui-field" readonly rows="8" aria-label={m.practice.homework.result} {@attach (field) => field.select()}>{text}</textarea>
	{/if}
</div>

<style>
	.result {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		justify-items: center;
		width: 100%;
	}

	p,
	ol {
		margin: 0;
	}

	.title {
		font-weight: 700;
	}

	ol {
		display: grid;
		gap: 0.6rem;
		width: 100%;
		padding-left: 1.75rem;
		text-align: start;
	}

	li::marker {
		color: var(--muted);
	}

	li > span {
		display: block;
	}

	.answer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.15rem 0.4rem;
		color: var(--ink-2);
	}

	.mark {
		display: inline-flex;
		color: var(--right);
	}

	.missed .mark {
		color: var(--stress);
	}

	small,
	.note {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	textarea {
		width: 100%;
	}
</style>
