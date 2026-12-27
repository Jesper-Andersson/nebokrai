// Who drew the symbol on each story's cover, as its licence asks us to say: at
// the end of the story, and together on the Sources page.

const MAKERS: Record<string, string[]> = {
	Delapouite: [
		'avtobus-nomer-shist',
		'babusyni-banany',
		'borshch',
		'chervona-kurochka',
		'choho-zh-vony-zradily',
		'chuzhyi-pidzhak',
		'chyi-tse-harbuz',
		'de-moi-kliuchi',
		'de-rudyi-kit',
		'duzhe-vysokyi-cholovik',
		'dva-stiltsi',
		'kanikuly-z-babuseiu',
		'kava-bez-tsukru',
		'koza-sobaka-ta-korova',
		'kurka-i-orel',
		'lift-ne-pratsiuie',
		'lysychka-i-rak',
		'mistse-nomer-simnadtsiat',
		'moia-persha-podorozh-do-velykoho-mista',
		'novyi-dim',
		'nozibele-i-try-volosyny',
		'pisnia-sakimy',
		'pro-dvokh-tsapiv',
		'rakhuiemo-tvaryn',
		'rishennia',
		'rukavychka',
		'shcho-skazala-sestra-vuzi',
		'solomianyi-bychok',
		'stara-fotohrafiia',
		'synii-velosyped',
		'telesyk',
		'tinhi-ta-korovy',
		'tom-prodavets-bananiv',
		'tsap-ta-baran',
		'vid-zaichyka',
		'vovk-viitom',
		'yak-kalai-rozmovliaie-z-kvitamy',
		'zavziatyi-zaiets',
		'zimbehvire'
	],
	Lorc: [
		'anansi-i-mudrist',
		'bidnyi-vovk',
		'chudova-zama',
		'chyi-tse-kit',
		'desiat-robitnykiv',
		'dva-torty',
		'ivasyk-ta-tarasyk',
		'khto-na-kukhni',
		'korzhyk',
		'kurka-i-bahatonizhka',
		'lyst-dlia-ivana',
		'malenka-nasinynka-istoriia-vanhari-maatai',
		'meni-podobaietsia-chytaty',
		'pan-kotskyi',
		'parasolka',
		'pomsta-voskoida',
		'shcho-ty-robysh',
		'shist-salativ',
		'simeinyi-retsept',
		'taras-znaie-dorohu',
		'vohon',
		'vorona-i-hadiuka',
		'voskovi-dity',
		'zapyska-na-dveriakh'
	],
	Skoll: [
		'dvi-kizochky',
		'dytyna-visliuk',
		'koza-dereza',
		'pokarannia'
	],
	Microsoft: [
		'chomu-u-hipopotamiv-nemaie-shersti',
		'holodnyi-krokodyl'
	],
	Quoting: [
		'mahozve'
	],
	'Caro Asercion': [
		'kutsa-lysytsia',
		'lysychka-i-zhuravel',
		'try-mishky-khytroshchiv'
	]
};

const GAME_ICONS = {
	site: 'Game-icons.net',
	url: 'https://game-icons.net/',
	licence: 'CC BY 3.0',
	licenceUrl: 'https://creativecommons.org/licenses/by/3.0/'
};
const FLUENT = {
	site: 'Fluent Emoji',
	url: 'https://github.com/microsoft/fluentui-emoji',
	licence: 'MIT',
	licenceUrl: 'https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE'
};

export function coverMaker(slug: string) {
	const maker = Object.keys(MAKERS).find((name) => MAKERS[name].includes(slug));
	return maker ? { maker, ...(maker === 'Microsoft' ? FLUENT : GAME_ICONS) } : null;
}
