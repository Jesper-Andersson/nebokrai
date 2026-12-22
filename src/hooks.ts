// Finds the page of an address, on the server and in the browser alike: the
// Ukrainian ones, /uk/…, are the same routes as the bare ones (src/lib/address.ts).
import type { Reroute } from '@sveltejs/kit/hooks';
import { barePath, isPagePath } from '#lib/address.ts';

export const reroute: Reroute = ({ url }) => {
	const path = barePath(url.pathname);
	// /uk/api/search is no address
	if (isPagePath(path)) return path;
};
