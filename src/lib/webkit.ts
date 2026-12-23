// Whether the browser is built on WebKit, the engine of Safari and of every
// browser on an iPhone or iPad. Only for what WebKit alone does and no feature
// test can tell beforehand: it deletes what a site has stored
// (review/forget.ts), and it keeps a site from Anki (anki-connect.ts).

export function isWebKit(userAgent: string): boolean {
	// Chrome on a Mac names AppleWebKit too, for old times' sake; on an iPhone it says CriOS and is WebKit
	return /iPhone|iPad|iPod|Macintosh/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Chrome\//.test(userAgent);
}
