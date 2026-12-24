// The rules whose words agree with another word (agreement.ts), by the id of
// their point: the past tense's, the future's, the commands', the
// possessives', the adjectives', the comparisons' and those of calling someone.
import { ADJECTIVES } from './adjectives.ts';
import type { AgreementRule } from './agreement.ts';
import { CALLING } from './calling.ts';
import { COMMANDS } from './commands.ts';
import { COMPARISONS } from './comparisons.ts';
import { FUTURE } from './future.ts';
import { PAST } from './past.ts';
import { GENDER } from './gender.ts';
import { OBJECTS } from './objects.ts';
import { PLURALS } from './plurals.ts';
import { POSSESSIVES } from './possessives.ts';
import { PRONOUNS } from './pronouns.ts';
import { STEMS } from './stems.ts';

const RULES: Readonly<Record<string, AgreementRule>> = { ...PAST, ...FUTURE, ...COMMANDS, ...POSSESSIVES, ...ADJECTIVES, ...COMPARISONS, ...STEMS, ...GENDER, ...PLURALS, ...OBJECTS, ...PRONOUNS, ...CALLING };

export const agreementRule = (point: string): AgreementRule | undefined => RULES[point];

export const isAgreementPoint = (point: string): boolean => point in RULES;
