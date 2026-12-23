// Both languages at once, for the server and the tests (`#messages`, ../i18n.ts).
import type { Lang } from '../settings.ts';
import { en, type Messages } from './en.ts';
import { uk } from './uk.ts';

const texts: Record<Lang, Messages> = { en, uk };

export const textsIn = (lang: Lang): Messages => texts[lang];

/** Nothing to wait for here. */
export async function loadTexts(_lang: Lang): Promise<void> {}
