// Saying that a sound did not come. A play button whose sound could not be
// loaded, or that found no Ukrainian voice in the browser, did nothing at all,
// on most pages that have one: the learner pressed it again, or thought the
// loudspeaker was off.
import { messagesFor } from './i18n.ts';
import { useSettings } from './settings.ts';
import type { Ended } from './speak.ts';
import { useToasts } from './toasts.ts';

/** As long as the message stays (toasts.ts): an impatient hand gets one of them, not a pile. */
const SHOWN_MS = 4000;

/** While a component is made: what tells the visitor how a sound ended, if that is anything to tell. */
export function useTellSilent(): (how: Ended) => void {
	const settings = useSettings();
	const toaster = useToasts();
	let until = 0;
	return (how) => {
		if ((how !== 'failed' && how !== 'voiceless') || Date.now() < until) return;
		until = Date.now() + SHOWN_MS;
		toaster.addToast({ data: { title: messagesFor(settings.lang).sound[how] } });
	};
}
