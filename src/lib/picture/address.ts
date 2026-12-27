// Where the picture of a page is: /picture/word/kava.png for /word/kava, and
// /picture/uk/word/kava.png for /uk/word/kava. Apart from the pictures
// themselves, because every page names its own and only the server draws them.
//
// Not under /api/, which robots.txt closes: a network that keeps to that file
// would show no picture.
import { localPath, type Lang } from '../address.ts';

/** The picture of the site itself: a file, drawn by scripts/og-image.ts, at the address the chats have known it by. */
export const SITE_PICTURE = '/og.png';

/** The pages nobody is sent a link to. */
const NOT_SENT = /^\/(stats|suggestions|phrases\/offline|review\/offline|saved\/offline|dev\/.*)$/;

/** For a page's path without its language, as a browser writes it (%D0%BA for к). */
export const picturePath = (path: string, lang: Lang): string =>
	NOT_SENT.test(path) || (path === '/' && lang === 'en') ? SITE_PICTURE : `/picture${localPath(path, lang)}.png`;

/** The page and the language of an address under /picture/; null when it is not one this site writes. */
export function pictured(rest: string): { path: string; lang: Lang } | null {
	if (!rest.endsWith('.png')) return null;
	const path = `/${rest.slice(0, -4)}`;
	// The front page in Ukrainian is /uk
	if (path === '/uk') return { path: '/', lang: 'uk' };
	return path.startsWith('/uk/') ? { path: path.slice(3), lang: 'uk' } : { path, lang: 'en' };
}
