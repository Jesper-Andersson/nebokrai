/** What was asked for on this page, to ask a newer worker for as well. */
const asked = new Set<string>();

/**
 * Have the service worker keep a page for a day without a connection (offline.ts has the messages), if there is a worker to ask.
 *
 * Right after a release the page is the new one and the worker still the last
 * release's, which would keep that one's page. The new worker takes over a moment
 * later, and is then asked again.
 */
export async function askToKeep(message: string): Promise<void> {
	if (!('serviceWorker' in navigator)) return;
	if (!asked.size) navigator.serviceWorker.addEventListener('controllerchange', () => asked.forEach((each) => void tell(each)));
	asked.add(message);
	await tell(message);
}

const tell = async (message: string) => (await navigator.serviceWorker.ready).active?.postMessage(message);
