import { sounds } from '#lib/server/phrases.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => ({ sounds: await sounds(url.origin) });
