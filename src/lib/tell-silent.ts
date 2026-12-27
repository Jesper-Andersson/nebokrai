// Saying that a sound did not come. A play button whose sound could not be
// loaded, or that found no Ukrainian voice in the browser, did nothing at all,
// on most pages that have one: the learner pressed it again, or thought the
// loudspeaker was off.
import { messagesFor } from './i18n.ts';
import { useSettings } from './settings.ts';
import type { Ended } from './speak.ts';
import { CLOSE_DELAY, useToasts } from './toasts.ts';

/** Until when the message is on show: an impatient hand gets one, not a pile, also from several buttons. Set in the browser only. */
let until = 0;

/**
 * While a component is made: what tells the visitor how a sound ended, if that
 * is anything to tell. `elsewhere`: the word's own page may have a recording.
 */
export function useTellSilent(): (how: Ended | 'elsewhere') => void {
	const settings = useSettings();
	const toaster = useToasts();
	return (how) => {
		if (how === 'heard' || how === 'stopped' || Date.now() < until) return;
		until = Date.now() + CLOSE_DELAY;
		toaster.addToast({ data: { title: messagesFor(settings.lang).sound[how] } });
	};
}
