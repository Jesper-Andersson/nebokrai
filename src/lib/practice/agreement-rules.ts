// The rules whose words agree with another word (agreement.ts), by the id of
// their point: the past tense's and the adjectives'.
import { ADJECTIVES } from './adjectives.ts';
import type { AgreementRule } from './agreement.ts';
import { PAST } from './past.ts';

const RULES: Readonly<Record<string, AgreementRule>> = { ...PAST, ...ADJECTIVES };

export const agreementRule = (point: string): AgreementRule | undefined => RULES[point];

export const isAgreementPoint = (point: string): boolean => point in RULES;
