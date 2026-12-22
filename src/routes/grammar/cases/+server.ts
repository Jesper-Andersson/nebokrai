// /grammar/cases has no page of its own: someone who takes the end off a
// case's address finds the seven side by side in the guide.
import { redirect } from '@sveltejs/kit';
import { localPath } from '#lib/address.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => redirect(302, localPath('/grammar#cases', locals.settings.lang));
