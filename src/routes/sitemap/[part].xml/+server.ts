// GET /sitemap/1.xml and on: the addresses of the site's pages, a part of them
// in each file (src/lib/seo.ts). /sitemap.xml lists the parts.
import { error } from '@sveltejs/kit';
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { sitemapPart } from '#lib/seo.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, url }) => {
	// Only a number written plainly, and not a long one: anything else would
	// reach the database at an address of its own
	if (!/^[1-9]\d?$/.test(params.part)) error(404);
	return cached(`${url.origin}/sitemap/${params.part}.xml`, __ANSWER_CODE__, async () => {
		const { db } = await getDatabases();
		const text = await sitemapPart(db, url.origin, Number(params.part));
		if (text === null) error(404);
		return new Response(text, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
	});
};
