// When the text of each page for learners last changed, for the sitemap. The
// release job finds it out and puts it among the site's files as
// page-dates.json (scripts/note-pages.ts). A build published by hand has no
// such file, and neither has `npm run dev`: the sitemap then gives no dates,
// which is better than wrong ones.
import { env } from 'cloudflare:workers';
import { dev } from '$app/env';

/** A page's path and when its text last changed, as a sitemap writes it. */
export type PageDates = Record<string, string>;

export async function pageDates(origin: string): Promise<PageDates> {
	if (dev || !env.ASSETS) return {};
	try {
		const answer = await env.ASSETS.fetch(`${origin}/page-dates.json`);
		return answer.ok ? await answer.json() : {};
	} catch {
		return {};
	}
}
