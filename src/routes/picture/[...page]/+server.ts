// GET /picture/word/kava.png: the picture that a chat or a social network puts
// beside a link to /word/kava (og:image in PageMeta.svelte). What it says is in
// src/lib/picture/pages.ts and how it looks in src/lib/picture/draw.ts.
//
// Drawn when it is asked for, in some 30 ms, and then kept as the site's other answers are.
// The address names a page and carries no text of its own: a picture that wrote
// whatever its address said would put anybody's words under this site's name.
import { error, redirect } from '@sveltejs/kit';
import bold from '#lib/assets/zakon/ttf/Zakon-Bold.ttf?inline';
import regular from '#lib/assets/zakon/ttf/Zakon-Regular.ttf?inline';
import { messagesFor, type Messages } from '#lib/i18n.ts';
import { SITE_PICTURE, pictured } from '#lib/picture/address.ts';
import { drawPicture, type Fonts, type SharePicture } from '#lib/picture/draw.ts';
import { readFont } from '#lib/picture/font.ts';
import { pagePicture, storyPicture, vesumPicture, wordPicture } from '#lib/picture/pages.ts';
import { MAX_WORD_LENGTH } from '#lib/saved.ts';
import { vesumWords, vesumWordsBySlug } from '#lib/search/vesum-word.ts';
import { wordSlug } from '#lib/search/slug.ts';
import { wordDetails, wordDetailsBySlug } from '#lib/search/word.ts';
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { textBySlug } from '#lib/texts.ts';
import type { RequestHandler } from './$types';

// The two files are part of the server's code, as text (data:font/ttf;base64,…):
// a Worker has no folder to read them from. Read once, when the first picture is drawn.
const fontOf = (file: string) => readFont(Uint8Array.from(atob(file.slice(file.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer);
let fonts: Fonts | undefined;

/** What to draw; null to show the site's own picture, undefined when there is no such page. */
async function contentOf(m: Messages, path: string): Promise<SharePicture | null | undefined> {
	const page = pagePicture(m, path);
	if (page) return page;
	const [, section, name, ...rest] = path.split('/');
	if (!name) return undefined;
	if (section === 'word') {
		// An entry without a slug can have any sign in it, a slash too
		const word = [name, ...rest].join('/');
		if (word.length > MAX_WORD_LENGTH) return undefined;
		const { db, vesum } = await getDatabases();
		const slugged = Boolean(wordSlug(word));
		const [entry] = await (slugged ? wordDetailsBySlug(db, word) : wordDetails(db, word));
		if (entry) return wordPicture(m, entry);
		const [other] = vesum ? await (slugged ? vesumWordsBySlug(db, vesum, word) : vesumWords(db, vesum, word)) : [];
		return other && vesumPicture(m, other);
	}
	if (section === 'read' && !rest.length) {
		const story = await textBySlug((await getDatabases()).db, name);
		return story ? storyPicture(m, story) : undefined;
	}
	return undefined;
}

export const GET: RequestHandler = async ({ params, url }) => {
	const asked = pictured(params.page);
	if (!asked) error(404);
	const { path, lang } = asked;
	const response = await cached(`${url.origin}/picture/${encodeURIComponent(params.page)}`, __ANSWER_CODE__, async () => {
		const content = await contentOf(messagesFor(lang), path);
		if (content === undefined) return new Response(null, { status: 404 });
		fonts ??= { bold: fontOf(bold), regular: fontOf(regular) };
		const picture = content && (await drawPicture(content, fonts, lang));
		return picture ? new Response(picture, { headers: { 'content-type': 'image/png' } }) : new Response(null, { status: 204 });
	});
	if (response.status === 404) error(404);
	if (response.status === 204) redirect(302, SITE_PICTURE);
	return response;
};
