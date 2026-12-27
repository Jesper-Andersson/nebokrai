// Hearing one word when its button is pressed: the radio steps aside for as
// long as it sounds, and a sound that does not come is told (tell-silent.ts).
// A list or a dialogue, where one follows another, has listening.svelte.ts and
// Dialogue.svelte.
import { useRadio } from './radio.svelte.ts';
import { play, type Ended } from './speak.ts';
import { useTellSilent } from './tell-silent.ts';

/** While a component is made: what plays `word` from its recording, or by the browser's voice. `then` replaces the telling. */
export function useHear(): (word: string, url?: string | null, then?: (how: Ended) => void) => () => void {
	const radio = useRadio();
	const tellSilent = useTellSilent();
	return (word, url, then = tellSilent) => {
		const unduck = radio.duck();
		return play(word, url, (how) => {
			unduck();
			then(how);
		});
	};
}
