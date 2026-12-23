import { loadTexts } from '#messages';
import { langOf } from '#lib/address.ts';
import type { LayoutLoad } from './$types';

// The page's language before the page: a browser is sent only the one it reads
// (src/lib/i18n.ts). Asked at every page, as Back can lead into the other
// language; it is fetched once.
export const load: LayoutLoad = async ({ url, data }) => {
	await loadTexts(langOf(url.pathname));
	return data;
};
