// The reminder for the visitor's own calendar (review/reminder.ts), and which
// browsers the warning about deleted progress is for (review/forget.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mayForget } from '../src/lib/review/forget.ts';
import { complete, daysForGoal, firstTime, googleLink, reminderFile, type Reminder } from '../src/lib/review/reminder.ts';

// Tuesday 22 December 2026, one o'clock, by the clock of wherever this runs
const NOW = new Date(2026, 11, 22, 13, 0);
const reminder: Reminder = {
	time: '18:30', days: [2, 4], title: 'Ukrainian flashcards', plan: 'After dinner, at the table; no phone',
	url: 'https://nebokrai.app/review'
};

test('the first time is the next chosen day, today if its time is still to come', () => {
	assert.deepEqual(firstTime(reminder, NOW), new Date(2026, 11, 22, 18, 30));
	assert.deepEqual(firstTime({ time: '09:00', days: [2, 4] }, NOW), new Date(2026, 11, 24, 9, 0));
	assert.deepEqual(firstTime({ time: '09:00', days: [2] }, NOW), new Date(2026, 11, 29, 9, 0));
	assert.deepEqual(firstTime({ time: '13:00', days: [0, 1, 2, 3, 4, 5, 6] }, NOW), new Date(2026, 11, 23, 13, 0));
});

test('a goal gives as many days as it asks for', () => {
	for (let goal = 1; goal <= 7; goal += 1) assert.equal(new Set(daysForGoal(goal)).size, goal);
	assert.equal(daysForGoal(0).length, 7);
	assert.ok(complete(reminder));
	assert.ok(!complete({ time: '', days: [1] }));
	assert.ok(!complete({ time: '24:00', days: [1] }));
	assert.ok(!complete({ time: '18:30', days: [] }));
});

test('the calendar file', () => {
	const file = reminderFile(reminder, NOW, 'abc');
	const lines = file.split('\r\n');
	assert.equal(lines[0], 'BEGIN:VCALENDAR');
	assert.equal(lines.at(-2), 'END:VCALENDAR');
	for (const line of [
		'UID:abc@nebokrai.app', 'DTSTART:20261222T183000', 'DTEND:20261222T184000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH',
		'SUMMARY:Ukrainian flashcards', 'TRIGGER:PT0S'
	]) assert.ok(lines.includes(line), line);
	assert.match(file, /DTSTAMP:\d{8}T\d{6}Z\r\n/);
	// Commas, semicolons and line ends mean something in the file, so those of the plan are marked
	const unfolded = file.replaceAll('\r\n ', '');
	assert.ok(unfolded.includes('DESCRIPTION:After dinner\\, at the table\\; no phone\\nhttps://nebokrai.app/review\r\n'));
	// Nothing in a plan can end its line and add one of its own
	assert.ok(!reminderFile({ ...reminder, plan: 'a\r\nATTACH:x' }, NOW, 'abc').includes('\nATTACH'));
});

test('long lines are folded at 75 bytes, never within a letter', () => {
	const plan = 'Коли п’ю ранкову каву, '.repeat(8).trim();
	const file = reminderFile({ ...reminder, plan }, NOW, 'abc');
	for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
	assert.ok(file.replaceAll('\r\n ', '').includes(plan.replaceAll(',', '\\,')));
});

test('the link to Google Calendar', () => {
	const url = new URL(googleLink(reminder, NOW, 'Europe/Stockholm'));
	assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
	assert.equal(url.searchParams.get('dates'), '20261222T183000/20261222T184000');
	assert.equal(url.searchParams.get('ctz'), 'Europe/Stockholm');
	assert.equal(url.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH');
	assert.equal(url.searchParams.get('details'), `${reminder.plan}\n${reminder.url}`);
});

test('the warning is for Safari and the browsers of an iPhone, not for the installed app', () => {
	const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
	const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
	const forgets = (userAgent: string, standalone = false) => mayForget({ userAgent, standalone });
	assert.ok(forgets(`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`));
	assert.ok(forgets(`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`));
	assert.ok(forgets(`${MAC} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`));
	assert.ok(!forgets(`${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, true));
	assert.ok(!forgets(`${MAC} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`));
	assert.ok(!forgets('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0'));
	assert.ok(!forgets('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'));
});
