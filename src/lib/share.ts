/**
 * Pass an address on. On a phone or a tablet it opens the system's share
 * sheet, where the messengers are; with a mouse it copies the address, because
 * a desktop share sheet offers little that pasting does not. Null once the
 * sheet is closed, whatever was chosen in it: the phone has said it already.
 */
export async function passOn(url: string, title: string): Promise<'copied' | 'notCopied' | null> {
	if (byShareSheet()) {
		// Closing the sheet without choosing rejects the promise: not an error
		await navigator.share({ title, url }).catch(() => {});
		return null;
	}
	try {
		// Absent on a page not served over HTTPS, refused when the browser forbids it
		await navigator.clipboard.writeText(url);
		return 'copied';
	} catch {
		return 'notCopied';
	}
}

/** Whether passOn() opens a share sheet here. In the browser only. */
export const byShareSheet = (): boolean =>
	typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;

/** The same for a text of several lines: a homework's result. */
export async function passOnText(text: string): Promise<'copied' | 'notCopied' | null> {
	if (byShareSheet()) {
		await navigator.share({ text }).catch(() => {});
		return null;
	}
	try {
		await navigator.clipboard.writeText(text);
		return 'copied';
	} catch {
		return 'notCopied';
	}
}
