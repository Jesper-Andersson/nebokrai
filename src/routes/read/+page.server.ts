import { storyList } from '#lib/server/counts.ts';
import type { PageServerLoad } from './$types';

// Every story, with the words each is made of, so the page can say how much
// of each the visitor knows from their own cards, in the browser. Kept in
// Cloudflare's cache under /cache/read (src/lib/server/counts.ts).
export const load: PageServerLoad = async ({ url }) => ({ texts: await storyList(url.origin) });
