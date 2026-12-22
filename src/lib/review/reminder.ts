// A reminder to practise, put in the visitor's own calendar: a file every
// calendar reads (iCalendar, RFC 5545), or a link that fills in an event in
// Google Calendar. It is made here in the browser and nothing about it is
// kept or sent to the site; to stop it, the event is deleted.
//
// Why a calendar and not notifications. A reminder brought school pupils to
// their vocabulary app on the day it came, but over five weeks those who got
// reminders studied no more than those who did not, and less on the days
// without one (85 pupils, https://pmc.ncbi.nlm.nih.gov/articles/PMC11192903/).
// So it is offered to those who look for it, never asked for them, and
// carries the visitor's own plan (goal-plan on /review): in a trial with 357
// pupils the better the plan, the likelier the studying
// (https://sciety.org/articles/activity/10.31234/osf.io/jsmq4_v2). Both were children; that it
// helps adults is a guess.

/** RFC 5545's names of the days, by JavaScript's number (0 is Sunday). */
const DAY_NAMES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
/** The days of a week as a calendar here shows them, Monday first. */
export const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;
const MINUTES = 10;

export interface Reminder {
	/** "18:30", as an <input type="time"> gives it */
	time: string;
	/** Days of the week, 0 is Sunday */
	days: readonly number[];
	title: string;
	/** The visitor's plan, or empty */
	plan: string;
	url: string;
}

/** Days to begin with for a weekly goal: spread over the week, every day without a goal. */
export function daysForGoal(goal: number): number[] {
	return [[...WEEK], [1], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [...WEEK]][goal] ?? [...WEEK];
}

/** Whether there is an event to make: a time, and a day at least. */
export const complete = (reminder: Pick<Reminder, 'time' | 'days'>) =>
	/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time) && reminder.days.length > 0;

/** The first time the reminder comes, by the clock of the place the visitor is in. */
export function firstTime({ time, days }: Pick<Reminder, 'time' | 'days'>, now: Date): Date {
	const [hours, minutes] = time.split(':').map(Number);
	const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
	// Seven steps reach every day of the week, and today again when its time has passed
	while (first <= now || !days.includes(first.getDay())) first.setDate(first.getDate() + 1);
	return first;
}

const two = (n: number) => String(n).padStart(2, '0');
/** 20261222T183000, with no zone: half past six wherever the visitor is, summer or winter. */
const local = (d: Date) =>
	`${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const rule = (days: readonly number[]) =>
	`RRULE:FREQ=WEEKLY;BYDAY=${WEEK.filter((day) => days.includes(day)).map((day) => DAY_NAMES[day]).join(',')}`;
const end = (start: Date) => new Date(start.getTime() + MINUTES * 60_000);
const note = ({ plan, url }: Reminder) => [plan, url].filter(Boolean).join('\n');

/** A line of at most 75 bytes, the rest on lines that begin with a space, never cut within a letter. */
function fold(line: string): string {
	const bytes = new TextEncoder();
	const lines = [''];
	let room = 75;
	for (const ch of line) {
		const size = bytes.encode(ch).length;
		if (size > room) {
			lines.push(' ');
			room = 74;
		}
		lines[lines.length - 1] += ch;
		room -= size;
	}
	return lines.join('\r\n');
}

const escaped = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** The calendar file. `uid` names the event for good: the same file opened twice is one event. */
export function reminderFile(reminder: Reminder, now: Date, uid: string): string {
	const start = firstTime(reminder, now);
	return [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Nebokrai//Reminder//EN',
		'BEGIN:VEVENT',
		`UID:${uid}@nebokrai.app`,
		`DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
		`DTSTART:${local(start)}`,
		`DTEND:${local(end(start))}`,
		rule(reminder.days),
		`SUMMARY:${escaped(reminder.title)}`,
		`DESCRIPTION:${escaped(note(reminder))}`,
		`URL:${reminder.url}`,
		// Free, not busy: ten minutes of flashcards should not stop anyone booking a meeting
		'TRANSP:TRANSPARENT',
		'BEGIN:VALARM',
		'ACTION:DISPLAY',
		`DESCRIPTION:${escaped(reminder.title)}`,
		'TRIGGER:PT0S',
		'END:VALARM',
		'END:VEVENT',
		'END:VCALENDAR',
		''
	].map(fold).join('\r\n');
}

/** The address of Google Calendar's form with the event filled in; the visitor saves it there. */
export function googleLink(reminder: Reminder, now: Date, timeZone: string): string {
	const start = firstTime(reminder, now);
	return `https://calendar.google.com/calendar/render?${new URLSearchParams({
		action: 'TEMPLATE',
		text: reminder.title,
		details: note(reminder),
		dates: `${local(start)}/${local(end(start))}`,
		ctz: timeZone,
		recur: rule(reminder.days)
	})}`;
}
