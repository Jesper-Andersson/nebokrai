// The rules whose words agree with another word (agreement.ts), by the id of
// their point: the past tense's, the future's, the commands', the
// possessives', the adjectives' and the comparisons'.
import { ADJECTIVES } from './adjectives.ts';
import type { AgreementRule } from './agreement.ts';
import { COMMANDS } from './commands.ts';
import { COMPARISONS } from './comparisons.ts';
import { FUTURE } from './future.ts';
import { PAST } from './past.ts';
import { POSSESSIVES } from './possessives.ts';

const RULES: Readonly<Record<string, AgreementRule>> = { ...PAST, ...FUTURE, ...COMMANDS, ...POSSESSIVES, ...ADJECTIVES, ...COMPARISONS };

export const agreementRule = (point: string): AgreementRule | undefined => RULES[point];

export const isAgreementPoint = (point: string): boolean => point in RULES;
