// Who drew the symbol on each story's cover, as its licence asks us to say: at
// the end of the story, and together on the Sources page.

const MAKERS: Record<string, string[]> = {
	Delapouite: [
		'avtobus-nomer-shist',
		'babusyni-banany',
		'borshch',
		'chervona-kurochka',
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
		'mistse-nomer-simnadtsiat',
		'moia-persha-podorozh-do-velykoho-mista',
		'novyi-dim',
		'nozibele-i-try-volosyny',
		'pisnia-sakimy',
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
		'vid-zaichyka',
		'yak-kalai-rozmovliaie-z-kvitamy',
		'zavziatyi-zaiets',
		'zimbehvire'
	],
	Lorc: [
		'anansi-i-mudrist',
		'chudova-zama',
		'chyi-tse-kit',
		'dva-torty',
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
		'voskovi-dity',
		'zapyska-na-dveriakh'
	],
	Skoll: [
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
		'kutsa-lysytsia'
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
