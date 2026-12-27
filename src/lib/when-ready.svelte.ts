// A press on a button whose page is not ready to answer it yet.
//
// Start on the flashcards, the practice and the stress page was drawn grey until
// what the browser holds had been read, which on a slow phone is as long as the
// scripts take to come; a grey button hears no press, so it was lost without a
// sign (2026-12-25). Now the button is as it will be, says that it is
// busy, and does what was asked as soon as the page can.
import { untrack } from 'svelte';

/** Made while a component is, as it watches `ready` for as long as the component is there. */
export class WhenReady {
	#ready: () => boolean;
	#limit: number;
	#asked = $state.raw<{ button: string; act: () => void; until: number } | null>(null);

	/** `ready` may wait for a request, and that may bring nothing: after `limit` ms what was asked is done all the same. */
	constructor(ready: () => boolean, limit = Infinity) {
		this.#ready = ready;
		$effect(() => {
			const asked = this.#asked;
			if (!asked) return;
			const act = () => {
				this.#asked = null;
				untrack(asked.act);
			};
			if (ready()) return act();
			if (limit === Infinity) return;
			const timer = setTimeout(act, asked.until - Date.now());
			return () => clearTimeout(timer);
		});
		this.#limit = limit;
	}

	/** Which button waits, by the name it was pressed with; null when none does. */
	get waiting(): string | null {
		return this.#asked?.button ?? null;
	}

	/** Do it now, in the press itself, which Safari wants before it plays a sound; or once ready, if this is still the last press. */
	press(button: string, act: () => void) {
		if (this.#ready()) act();
		else this.#asked = { button, act, until: Date.now() + this.#limit };
	}
}
