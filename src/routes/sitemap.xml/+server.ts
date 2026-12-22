// GET /sitemap.xml: the list of the sitemap's parts, for search engines (see
// src/lib/seo.ts). static/robots.txt points at it. Kept in Cloudflare's cache
// like a search answer, so crawlers asking for it do not reach the database.
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { sitemapIndex } from '#lib/seo.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) =>
	// "parts": until December 2026 this address held the whole list, and a copy of it may still be kept
	cached(`${url.origin}/sitemap.xml?parts`, __ANSWER_CODE__, async () => {
		const { db } = await getDatabases();
		return new Response(await sitemapIndex(db, url.origin), {
			headers: { 'content-type': 'application/xml; charset=utf-8' }
		});
	});
