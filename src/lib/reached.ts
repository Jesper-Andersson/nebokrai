import { ANSWER_WAIT_MS } from './ask.ts';

/**
 * Whether the site answers at all, whatever it answers. A browser that says
 * it is online knows only that there is a network: at a café's wifi before the
 * login, or on a train, nothing may come through it
 * (https://developer.mozilla.org/docs/Web/API/Navigator/onLine).
 */
export const reached = (address: string): Promise<boolean> =>
	fetch(address, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(ANSWER_WAIT_MS) }).then(() => true, () => false);

/** How long to wait before each time of asking again (ms). After the last, that one goes on: once a minute costs next to nothing. */
export const ASK_AGAIN_MS: readonly number[] = [1000, 2000, 4000, 8000, 15_000, 30_000, 60_000];
