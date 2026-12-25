// Recording the learner for a few seconds, so that they can hear themselves
// beside the speaker (RecordCompare.svelte). Browser only. What is recorded is
// a Blob in the memory of the page: nothing here sends or stores it.
//
// No score, on purpose: see the component. No Svelte, so `npm test` runs this file.

/** The longest take. A word is a second or two and the longest phrase under three; this is for a Stop forgotten. */
export const LONGEST_MS = 10_000;

/** Why there is no recording: the browser or the visitor refused, there is no microphone, this browser cannot record, or something else. */
export type Refusal = 'blocked' | 'missing' | 'unsupported' | 'failed';

/** What a take ends as: the sound, a reason there is none, or null when it was called off. */
export type Take = Blob | Refusal | null;

/**
 * The browsers inside some apps, which open a link from a chat, have no way to
 * record. "Try again" was no advice there.
 */
export const canRecord = (): boolean =>
	typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

/** What this needs of the browser, so that a test can stand in for it. */
export interface Recording {
	open: () => Promise<MediaStream>;
	create: (stream: MediaStream) => MediaRecorder;
}

// A name of the site's own: a MediaRecorder's NotSupportedError is about one microphone's sound
const NO_API = 'NoRecordingApi';

// The browser's own choices of echo and noise treatment: they are made for speech
const BROWSER: Recording = {
	open: async () => {
		if (!canRecord()) throw Object.assign(new Error('No recording here'), { name: NO_API });
		return navigator.mediaDevices.getUserMedia({ audio: true });
	},
	create: (stream) => new MediaRecorder(stream)
};

const refusal = (error: unknown): Refusal => {
	const name = error instanceof Error ? error.name : '';
	return name === 'NotAllowedError' || name === 'SecurityError' ? 'blocked' : name === 'NotFoundError' ? 'missing'
		: name === NO_API ? 'unsupported' : 'failed';
};

/**
 * One take at a time. The microphone is let go of as soon as a take ends,
 * however it ends: the browser's red dot must not outlive the recording, and
 * an iPhone plays sound quietly for as long as the microphone is open.
 */
export function recorder({ open, create }: Recording = BROWSER) {
	/** Ends the take under way: kept, or called off. */
	let end: (keep: boolean) => void = () => {};

	return {
		/** `started` runs when the microphone is listening, which can be long after the press: the browser may ask first. */
		async record(started: () => void): Promise<Take> {
			end(false);
			let over = false;
			let calledOff = () => {};
			const off = new Promise<null>((resolve) => (calledOff = () => resolve(null)));
			end = () => {
				over = true;
				calledOff();
			};

			// Not awaited alone: a visitor may leave with the browser's question still open
			const opening = (async () => open())();
			opening.then((late) => over && release(late), () => {});
			let stream: MediaStream | null;
			try {
				stream = await Promise.race([opening, off]);
			} catch (error) {
				return over ? null : refusal(error);
			}
			if (!stream || over) return null;

			const listening = stream;
			let limit: ReturnType<typeof setTimeout> | undefined;
			try {
				return await new Promise<Take>((resolve) => {
					const parts: Blob[] = [];
					const machine = create(listening);
					machine.ondataavailable = ({ data }) => void parts.push(data);
					machine.onstart = started;
					machine.onerror = () => resolve('failed');
					// Also when the microphone is unplugged: what was said until then is kept
					machine.onstop = () => {
						const sound = new Blob(parts, { type: machine.mimeType });
						resolve(sound.size ? sound : 'failed');
					};
					end = (keep) => {
						if (!keep) resolve(null);
						if (machine.state !== 'inactive') machine.stop();
					};
					limit = setTimeout(() => end(true), LONGEST_MS);
					machine.start();
				});
			} catch (error) {
				return refusal(error);
			} finally {
				clearTimeout(limit);
				end = () => {};
				release(listening);
			}
		},
		/** Enough: keep what was said. Before the microphone has opened there is nothing to keep. */
		stop: () => end(true),
		/** Call the take off. */
		cancel: () => end(false)
	};
}

function release(stream: MediaStream): void {
	for (const track of stream.getTracks()) track.stop();
}
