// /grammar/cases has no page of its own: someone who takes the end off a
// case's address finds the seven side by side in the guide.
import { redirect } from '@sveltejs/kit';

export const GET = () => redirect(302, '/grammar#cases');
