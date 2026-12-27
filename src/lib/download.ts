/** Hand something made in the page to the browser as a file to keep. */
export function download(name: string, type: string, content: string | Blob): void {
	const url = URL.createObjectURL(new Blob([content], { type }));
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	link.click();
	// Not at once: the browser may not have started reading the file yet.
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
