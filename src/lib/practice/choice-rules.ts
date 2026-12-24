// What each rule of choosing says, for its card (RuleCard.svelte) and its
// lesson's page: relative.ts, aspect.ts and the others have the sentences written
// for it, and choice.ts asks them. The rules stood beside the sentences until
// 2026-12-24, and every page that showed one, /practice and the placement test
// among them, brought the visitor all 71 KB of sentences, which are drawn on the
// server. So nothing here imports them (tests/answer-code.test.ts).

/** A row of what a rule says, for its card and the lesson's page: the clues, a verb with one, and what it means. */
export interface ChoiceRule {
	/** A key of `practice.verb.when` in i18n.ts. */
	when: string;
	clues: string;
	/** The verb in [ ], as intros.ts marks it. */
	example: string;
}

// aspect.ts
const ASPECT_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'aspect-habit': [
		{ when: 'aspect-repeated', clues: 'щодня, часто, завжди', example: 'щодня [чита́в]' },
		{ when: 'aspect-once', clues: 'раптом; … і пішов', example: '[прочита́в] і пішов' }
	],
	'aspect-process': [
		{ when: 'aspect-lasting', clues: 'довго, цілий день, дві години, все ще', example: 'довго [чита́в]' },
		{ when: 'aspect-done', clues: 'нарешті, за годину', example: 'нарешті [прочита́в]' }
	],
	'aspect-future': [
		{ when: 'future-lasting', clues: 'щодня, довго, цілий день', example: '[бу́ду чита́ти] цілий день' },
		{ when: 'future-done', clues: 'до кінця; … і піду', example: '[прочита́ю] до кінця' }
	]
};

// motion.ts
const MOTION_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'motion-way': [
		{ when: 'motion-foot', clues: 'пішки, сходами, босоніж', example: '[йду] пішки' },
		{ when: 'motion-ride', clues: 'автобусом, на машині', example: '[ї́ду] автобусом' }
	],
	'motion-foot': [
		{ when: 'motion-trip', clues: 'завтра, дивись, зачекай', example: 'завтра [йду]' },
		{ when: 'motion-often', clues: 'часто, рідко, ніколи', example: 'часто [ходжу́]' },
		{ when: 'motion-general', clues: 'вміти, туди-сюди', example: 'вмію [ходи́ти]' }
	],
	'motion-ride': [
		{ when: 'motion-trip', clues: 'завтра, дивись, цього літа', example: 'завтра [ї́ду]' },
		{ when: 'motion-often', clues: 'часто, рідко, ніколи', example: 'часто [ї́жджу]' },
		{ when: 'motion-general', clues: 'вміти, цілий день містом', example: 'вмію [ї́здити]' }
	],
	'motion-four': [
		{ when: 'motion-foot-trip', clues: 'завтра + пішки', example: 'завтра [йду] пішки' },
		{ when: 'motion-foot-often', clues: 'часто + пішки', example: 'часто [ходжу́] пішки' },
		{ when: 'motion-ride-trip', clues: 'завтра + поїздом', example: 'завтра [ї́ду] поїздом' },
		{ when: 'motion-ride-often', clues: 'часто + поїздом', example: 'часто [ї́жджу] поїздом' }
	]
};

// prefixes.ts
const PREFIX_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'prefix-arrive': [
		{ when: 'prefix-come', clues: 'при-', example: '[прийшо́в] до нас' },
		{ when: 'prefix-leave', clues: 'по- (пі-)', example: '[пішо́в] звідси' }
	],
	'prefix-inside': [
		{ when: 'prefix-in', clues: 'за- + у, до', example: '[зайшо́в] у клас' },
		{ when: 'prefix-out', clues: 'ви- + з', example: '[ви́йшов] з класу' }
	],
	'prefix-way': [
		{ when: 'prefix-up-to', clues: 'під- + до', example: '[підійти́] до вікна' },
		{ when: 'prefix-away', clues: 'від- + від', example: '[відійти́] від вікна' },
		{ when: 'prefix-across', clues: 'пере- + через', example: '[перейти́] через міст' },
		{ when: 'prefix-as-far-as', clues: 'до- + до', example: '[дійти́] до центру' },
		{ when: 'prefix-round', clues: 'об- (обі-)', example: '[обійти́] озеро' }
	],
	'prefix-often': [
		{ when: 'prefix-each-time', clues: 'щодня, часто', example: 'щодня [прихо́дить]' },
		{ when: 'prefix-one-time', clues: 'раптом, щойно', example: 'щойно [прийшо́в]' }
	]
};

// relative.ts
const RELATIVE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'yakyi-gender': [
		{ when: 'yakyi-masculine', clues: 'лікар, поїзд', example: 'лікар, [яки́й] живе тут' },
		{ when: 'yakyi-feminine', clues: 'жінка, річка', example: 'жінка, [яка́] живе тут' },
		{ when: 'yakyi-neuter', clues: 'місто, дерево', example: 'місто, [яке́] росте' },
		{ when: 'yakyi-plural', clues: 'люди, квитки', example: 'люди, [які́] живуть тут' }
	],
	'yakyi-case': [
		{ when: 'yakyi-subject', clues: 'хто? що?', example: 'жінка, [яка́] живе тут' },
		{ when: 'yakyi-object', clues: 'кого? що?', example: 'жінка, [яку́] я бачу' },
		{ when: 'yakyi-other', clues: 'кому? ким? чим?', example: 'жінка, [які́й] я допомагаю' }
	],
	'yakyi-prep': [
		{ when: 'yakyi-locative', clues: 'у, на', example: 'дім, у [яко́му] я живу' },
		{ when: 'yakyi-instrumental', clues: 'разом з, під, над', example: 'друг, з [яки́м] я працюю' },
		{ when: 'yakyi-genitive', clues: 'до, від, без', example: 'друг, до [яко́го] я їду' },
		{ when: 'yakyi-accusative', clues: 'про, за, на', example: 'книжка, про [яку́] говорять' }
	]
};

// conditions.ts
const CONDITION_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'if-word': [
		{ when: 'if-real', clues: 'буде, поїдемо, візьми', example: '[якщо́] буде дощ' },
		{ when: 'if-unreal', clues: 'мав, поїхали б', example: '[якби́] я мав час' }
	],
	'if-verb': [
		{ when: 'would-main', clues: 'якби …', example: 'я [б прийшо́в]' },
		{ when: 'past-after-yakby', clues: 'якби', example: 'якби я [знав]' },
		{ when: 'will-main', clues: 'якщо …', example: 'я [прийду́]' }
	],
	'shchob-word': [
		{ when: 'shcho-fact', clues: 'знаю, чули, рада', example: 'знаю, [що] він прийшов' },
		{ when: 'shchob-wish', clues: 'хочу, прошу, треба', example: 'хочу, [щоб] він прийшов' }
	],
	'shchob-verb': [
		{ when: 'shchob-same', clues: 'щоб', example: 'прийшов, щоб [допомогти́]' },
		{ when: 'shchob-other', clues: 'щоб ти, щоб діти', example: 'щоб ти [допомі́г]' }
	]
};

// participles.ts
const PARTICIPLE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'participle-ending': [
		{ when: 'participle-subject', clues: 'вікно, двері', example: 'вікно [відчи́нене]' },
		{ when: 'participle-case', clues: 'у будинку, книжкою', example: 'у домі, [збудо́ваному] давно' }
	],
	'participle-who': [
		{ when: 'participle-done-to', clues: 'цим лікарем', example: 'книжка, [напи́сана] ним' },
		{ when: 'participle-doer', clues: 'цю книжку', example: 'лікар, [яки́й написа́в] її' }
	],
	'participle-no': [
		{ when: 'no-accusative', clues: 'книжку, роботу', example: 'книжку [напи́сано]' },
		{ when: 'no-agree', clues: 'книжка, робота', example: 'книжка [напи́сана]' }
	]
};

// verbal-adverbs.ts
const VERBAL_ADVERB_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'adverb-time': [
		{ when: 'adverb-while', clues: '-чи', example: '[чита́ючи], сміялася' },
		{ when: 'adverb-after', clues: '-вши', example: '[прочита́вши], заплакала' }
	],
	'adverb-who': [
		{ when: 'adverb-same', clues: 'я … і я …', example: 'повертаючись, [я зустрі́в] його' },
		{ when: 'adverb-other', clues: 'я …, а дощ …', example: '[коли́ я поверта́вся], почався дощ' }
	]
};

// because.ts
const BECAUSE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'because-so': [
		{ when: 'because-reason', clues: 'чому?', example: 'взяв парасольку, [бо] йшов дощ' },
		{ when: 'because-result', clues: 'і що далі?', example: 'йшов дощ, [тому́] я взяв парасольку' }
	],
	'because-although': [
		{ when: 'although-despite', clues: 'холодно, але …', example: 'без куртки, [хоча́] холодно' },
		{ when: 'although-reason', clues: 'холодно, тому …', example: 'у куртці, [бо] холодно' }
	]
};

// own.ts
const OWN_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'own-whose': [
		{ when: 'own-same', clues: 'Марія → Марія', example: 'Марія любить [свою́] роботу' },
		{ when: 'own-other', clues: 'я → Марія', example: 'я знаю [її́] роботу' }
	],
	'own-subject': [
		{ when: 'own-is-subject', clues: 'син живе', example: '[її́] син живе тут' },
		{ when: 'own-not-subject', clues: 'вона любить', example: 'вона любить [свого́] сина' }
	],
	'own-form': [
		{ when: 'own-form-verb', clues: 'люблю кого? що?', example: 'люблю [своє́] місто' },
		{ when: 'own-form-prep', clues: 'без, про, у, зі', example: 'у [своє́му] місті' }
	]
};

// nobody.ts
const NOBODY_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'nobody-word': [
		{ when: 'nobody-with-ne', clues: 'не, немає', example: '[ніхто́] не відповів' },
		{ when: 'nobody-without-ne', clues: 'стукає, забув', example: '[хтось] стукає' }
	],
	'nobody-verb': [
		{ when: 'nobody-needs-ne', clues: 'ніхто, нічого, ніколи', example: 'ніхто [не зна́є]' },
		{ when: 'somebody-no-ne', clues: 'хтось, щось, колись', example: 'хтось [зна́є]' }
	],
	'nobody-form': [
		{ when: 'nobody-case', clues: 'бачу кого? кажу кому?', example: '[ніко́го] не бачу' },
		{ when: 'nobody-split', clues: 'з, про, до, у', example: '[ні з ким] не говорю' }
	]
};

// number-cases.ts
const NUMBER_CASE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'number-two': [
		{ when: 'number-two-gen', clues: 'біля, після, без, у', example: 'біля [двох] парків' },
		{ when: 'number-two-dat', clues: 'допомогла кому?', example: 'допомогла [двом] учням' },
		{ when: 'number-two-ins', clues: 'з, між', example: 'з [двома́] дітьми' }
	],
	'number-five': [
		{ when: 'number-five-y', clues: 'до, після, у, кому?', example: 'після [п’яти́] уроків' },
		{ when: 'number-five-ma', clues: 'з, між, перед', example: 'з [п’ятьма́] валізами' }
	],
	'number-noun': [
		{ when: 'number-noun-case', clues: 'з п’ятьма, у трьох', example: 'з п’ятьма [студе́нтами]' },
		{ when: 'number-noun-plain', clues: 'три, п’ять', example: 'п’ять [книжо́к]' }
	]
};

const RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	...ASPECT_RULES, ...MOTION_RULES, ...PREFIX_RULES, ...RELATIVE_RULES, ...CONDITION_RULES, ...PARTICIPLE_RULES,
	...VERBAL_ADVERB_RULES, ...BECAUSE_RULES, ...OWN_RULES, ...NOBODY_RULES, ...NUMBER_CASE_RULES
};

export const choiceRules = (point: string): readonly ChoiceRule[] => RULES[point] ?? [];
