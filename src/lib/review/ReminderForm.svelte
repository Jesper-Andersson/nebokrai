<!-- Under the weekly goal and the plan on /review: a reminder to practise, put
     in the visitor's own calendar (review/reminder.ts). Nothing chosen here is
     kept: once the event is made, the calendar has it. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { daysForGoal, complete, googleLink, reminderFile, WEEK, type Reminder } from '#lib/review/reminder.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { weekday } from '#lib/learn/days.ts';
	import { useSettings } from '#lib/settings.ts';

	let { goal, plan }: { goal: number; plan: string } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang).review.reminder);
	let locale = $derived(settings.lang === 'uk' ? 'uk' : 'en-GB');

	let time = $state('18:00');
	// The goal's days, until the visitor chooses some
	let chosen = $state.raw<number[] | null>(null);
	let days = $derived(chosen ?? daysForGoal(goal));
	let ready = $derived(complete({ time, days }));

	/** The days' names from a week that is known: 5 January 1970 was a Monday, day 4 of the count. */
	const name = (day: number, width: 'short' | 'long') =>
		width === 'short'
			? weekday(locale, 4 + ((day + 6) % 7), 'short')
			: new Date(Date.UTC(1970, 0, 5 + ((day + 6) % 7))).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });

	const reminder = (): Reminder => ({ time, days, plan, title: m.event, url: location.origin + linkTo('/review') });

	function save() {
		const url = URL.createObjectURL(
			new Blob([reminderFile(reminder(), new Date(), crypto.randomUUID())], { type: 'text/calendar;charset=utf-8' })
		);
		const link = document.createElement('a');
		link.href = url;
		link.download = 'nebokrai.ics';
		link.click();
		// Not at once: the browser may not have started reading the file yet.
		setTimeout(() => URL.revokeObjectURL(url), 10_000);
	}

	function google() {
		open(googleLink(reminder(), new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone), '_blank', 'noopener');
	}
</script>

<h3 class="ui-label" id="reminder">{m.heading}</h3>
<div class="when" role="group" aria-labelledby="reminder">
	<label class="time">
		<span class="ui-sr-only">{m.time}</span>
		<input class="ui-field" type="time" bind:value={time} required />
	</label>
	<div class="days">
		{#each WEEK as day (day)}
			<label class="ui-chip">
				<input
					type="checkbox"
					class="ui-sr-only"
					checked={days.includes(day)}
					onchange={(event) => (chosen = event.currentTarget.checked ? [...days, day] : days.filter((d) => d !== day))}
				/>
				<span aria-hidden="true">{name(day, 'short')}</span>
				<span class="ui-sr-only">{name(day, 'long')}</span>
			</label>
		{/each}
	</div>
</div>
<div class="add">
	<button type="button" class="ui-btn" disabled={!ready} onclick={save}>{m.file}</button>
	<button type="button" class="ui-btn" disabled={!ready} onclick={google}>{m.google}</button>
</div>
<p class="hint">{m.hint}</p>

<style>
	h3 {
		margin: 0;
	}

	.when,
	.days,
	.add {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
	}

	.when {
		gap: 0.6rem;
	}

	.time input {
		width: auto;
	}

	.days .ui-chip {
		position: relative;
		padding-inline: 0.6rem;
	}

	.hint {
		margin: -0.25rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
		line-height: 1.45;
	}
</style>
