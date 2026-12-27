// The sound of the whole way through moving to Ukraine, downloaded at the press
// of a button (RouteSound.svelte). It goes on while the visitor reads other
// pages of the site, so its state is the browser's and not the component's.
// Nothing here is touched on the server, where it would be shared between visitors.
import { keepFiles, notKept } from './keep-phrases.ts';
import { ROUTE_SOUND_MB, routeFiles } from './route-files.ts';

export class RouteSound {
	readonly total = routeFiles().length;
	/** How many are not in this browser; null until it has been looked, and where none can be kept. */
	left = $state<number | null>(null);
	working = $state(false);
	failed = $state(false);
	/** Of what is left, in MB with one decimal: the files are much of a size. */
	mb = $derived(Math.max(0.1, (ROUTE_SOUND_MB * (this.left ?? 0)) / this.total).toFixed(1));

	/** Look what is here already: the pages opened have kept their own. */
	async look(): Promise<void> {
		if (this.working) return;
		try {
			this.left = (await notKept(routeFiles())).length;
		} catch {
			this.left = null; // storage blocked: nothing is offered
		}
	}

	async download(): Promise<void> {
		if (this.working) return;
		this.working = true;
		this.failed = false;
		try {
			const files = await notKept(routeFiles());
			this.left = files.length;
			this.failed = !(await keepFiles(files, () => (this.left = Math.max(0, (this.left ?? 0) - 1))));
		} catch {
			this.failed = true;
		}
		this.working = false;
	}
}

export const routeSound = new RouteSound();
