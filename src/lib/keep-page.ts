/** Have the service worker keep a page for a day without a connection (offline.ts has the messages), if there is a worker to ask. */
export async function askToKeep(message: string): Promise<void> {
	if (!('serviceWorker' in navigator)) return;
	(await navigator.serviceWorker.ready).active?.postMessage(message);
}
