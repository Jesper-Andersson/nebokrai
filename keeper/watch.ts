// When an email goes out, and what it says. index.ts does the looking and the
// sending; this file only decides, so tests/keeper.test.ts can play days of
// trouble through it.
//
// A mail names what failed and how, never a visitor, a word, a search or a
// page's full address: a mailbox keeps what it gets for longer than the site does.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A thing is broken after this many looks in a row, five minutes apart, and mended after as many good ones: one slow answer is not a breakdown. */
export const LOOKS = 2;
/** What is still broken is told again after this long. */
export const AGAIN = DAY;
/** Whatever happens, no more mails than this in any 24 hours. */
export const MAX_MAILS = 6;
/** This many errors within ERRORS_WITHIN are told, at most once in AGAIN. Fewer are only in the monthly mail. A guess: raise it if it tells too often. */
export const MANY_ERRORS = 5;
export const ERRORS_WITHIN = HOUR;

export interface Look {
	/** What was looked at, in plain words: "The front page" */
	name: string;
	/** Why it is not well, or null when it is */
	wrong: string | null;
}

interface Trouble {
	since: number;
	wrong: string;
	bad: number;
	good: number;
	/** When it was last told of, or null */
	told: number | null;
}

/** What is remembered from one look to the next. */
export interface State {
	troubles: Record<string, Trouble>;
	/** Errors counted so far, by day and kind; the new ones are what a count has grown by. */
	seen: Record<string, number>;
	/** Errors since `errorsFrom` that no mail has told of */
	errors: Record<string, number>;
	errorsFrom: number;
	errorsTold: number;
	/** All errors since the last monthly mail */
	errorsInMonth: number;
	/** When the mails of the last 24 hours went out */
	mails: number[];
	/** The month (2026-12) the last "still watching" was sent in */
	month: string;
}

export interface Seen {
	looks: Look[];
	/** Counts by "day kind place" (recordServerError in the site's stats.ts), or null when they could not be read */
	errors: Record<string, number> | null;
	/** One line about the backups, for the monthly mail */
	backups: string;
}

export interface Mail {
	subject: string;
	text: string;
}

const SITE = 'nebokrai.app';
const when = (at: number) => `${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
const LOG = "Details are in Cloudflare's dashboard: Workers & Pages, nebokrai, Observability.";

/**
 * What to remember after a look, and the mail to send, if any. If the mail
 * cannot be sent, the old state is to be kept, so that it is tried again.
 */
export function decide(before: State | null, { looks, errors, backups }: Seen, now: number): { state: State; mail: Mail | null } {
	const month = new Date(now).toISOString().slice(0, 7);
	const first = before === null;
	const state: State = before ? structuredClone(before) : {
		troubles: {}, seen: {}, errors: {}, errorsFrom: now, errorsTold: 0, errorsInMonth: 0, mails: [], month
	};
	state.mails = state.mails.filter((at) => now - at < DAY);

	for (const { name, wrong } of looks) {
		const known = state.troubles[name];
		if (wrong !== null) {
			const trouble = (state.troubles[name] = known ?? { since: now, wrong, bad: 0, good: 0, told: null });
			trouble.wrong = wrong;
			// Only as far as it matters, so that a quiet state stays the same and need not be written
			trouble.bad = Math.min(LOOKS, trouble.bad + 1);
			trouble.good = 0;
		} else if (known) {
			known.good = Math.min(LOOKS, known.good + 1);
			if (known.told === null) delete state.troubles[name];
		}
	}
	// Something no longer looked at (a new version of this Worker) is not left hanging
	for (const name of Object.keys(state.troubles)) {
		if (!looks.some((look) => look.name === name)) delete state.troubles[name];
	}

	if (errors) {
		for (const [key, count] of Object.entries(errors)) {
			const fresh = first ? 0 : count - (state.seen[key] ?? 0);
			if (fresh <= 0) continue;
			// Without the day in front
			const what = key.slice(key.indexOf(' ') + 1);
			if (!Object.keys(state.errors).length) state.errorsFrom = now;
			state.errors[what] = (state.errors[what] ?? 0) + fresh;
			state.errorsInMonth += fresh;
		}
		state.seen = errors;
	}
	const many = Object.values(state.errors).reduce((sum, count) => sum + count, 0);
	const tellErrors = many >= MANY_ERRORS && now - state.errorsTold >= AGAIN;

	const troubles = Object.entries(state.troubles);
	const broken = troubles.filter(([, t]) => t.good === 0 && t.bad >= LOOKS && t.told === null);
	const still = troubles.filter(([, t]) => t.good === 0 && t.told !== null && now - t.told >= AGAIN);
	const mended = troubles.filter(([, t]) => t.told !== null && t.good >= LOOKS);

	const lines: string[] = [];
	const subjects: string[] = [];
	const part = (heading: string, items: string[]) => {
		if (items.length) lines.push(heading, ...items.map((item) => `- ${item}`), '');
	};
	const names = (list: [string, Trouble][]) => list.length === 1 ? list[0][0] : `${list.length} things`;
	const describe = ([name, t]: [string, Trouble]) => `${name}: ${t.wrong} (since ${when(t.since)})`;
	if (broken.length) subjects.push(`${names(broken)} not working`);
	if (still.length) subjects.push(`${names(still)} still not working`);
	if (tellErrors) subjects.push(`${many} errors on the server`);
	if (mended.length) subjects.push(`${names(mended)} working again`);
	part('Not working:', broken.map(describe));
	part('Still not working:', still.map(describe));
	part('Working again:', mended.map(([name, t]) => `${name} (broke ${when(t.since)})`));
	if (tellErrors) {
		const kinds = Object.entries(state.errors).sort(([, a], [, b]) => b - a);
		part(`Errors that visitors met since ${when(state.errorsFrom)}, by kind and type of page:`, [
			...kinds.slice(0, 10).map(([what, count]) => `${count} × ${what}`),
			...(kinds.length > 10 ? [`and ${kinds.length - 10} other kinds`] : [])
		]);
	}
	if (broken.length || still.length || tellErrors) lines.push(LOG, '');
	// Said when it starts and once a month: silence must mean that all is well, and not that the keeper has stopped
	const hello = first || state.month !== month;
	if (hello) {
		lines.push(
			first
				? `The keeper has started. It looks at ${SITE} every five minutes and writes when something breaks.`
				: `The keeper is still watching ${SITE}. ${state.errorsInMonth} server errors since the last monthly mail.`,
			backups,
			'It writes once a month. If the mail for a month does not come, the keeper has stopped.', ''
		);
		subjects.push(first ? 'the keeper has started' : 'monthly report');
	}

	let mail: Mail | null = null;
	if (subjects.length && state.mails.length < MAX_MAILS) {
		state.mails.push(now);
		if (state.mails.length === MAX_MAILS) lines.push(`This is mail ${MAX_MAILS} in 24 hours, so the next one waits until a day has passed since the first.`, '');
		mail = { subject: `${SITE}: ${subjects.join(', ')}`, text: lines.join('\n').trimEnd() + '\n' };
		for (const [, t] of [...broken, ...still]) t.told = now;
		for (const [name] of mended) delete state.troubles[name];
		if (tellErrors) {
			state.errors = {};
			state.errorsTold = now;
		}
		if (hello) {
			state.month = month;
			state.errorsInMonth = 0;
		}
	}
	// A few errors in an hour are let go; they are in the month's number
	if (now - state.errorsFrom >= ERRORS_WITHIN) state.errors = {};
	return { state, mail };
}
