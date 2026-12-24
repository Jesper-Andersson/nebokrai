// What a computer voice reads at /read and /modern-texts: for each tale and
// each modern text, its sound files in the order of its pages or paragraphs. A
// tale's first file is its page 2, as page 1 is the title. The voice is Piper's
// `ukrainian_tts` (CC0).
//
// Made by data/read_aloud.py; do not edit by hand.

const FILES: Readonly<Record<string, string>> = {
	'chervona-kurochka': '42c2e02b6408 791c16fb6d9a 493c9a135247 b4380187a596 665039102170 493c9a135247 7880ba1a7c5c ddb7ac426393 493c9a135247 6345e66b3d68 98f0b02c1a1e d2a312b66258 9a21d7ea0fb9 d0f486f9759b',
	'vid-zaichyka': '332189c076e0 e1fa7741fffe 76d093797510 048f11e50529 a83b07aec020 6b87682bdec6 ddf8ad560ae2 42bf9171fec8 b15d7ff4dab3 01444c59dfc0',
	'zavziatyi-zaiets': '279e7046fc2a 5b12c4329cde b0f0413b5418 018e31a247e7 2c245d9df340 d408f836493f 0ae244c58757 ab8e09f17d1d ec4dec6d688c d0de4393ed26',
	'kutsa-lysytsia': 'd5ead2538509 4dfcad23b10b 6befd74ba04d 9017469d73ed 6eb7317ffa5d 0737aeddf174 15ca18611c5b c38793830143 950b0d453aca 95e10fe69446 1ed67c662c9f 14944d17bcbe 77ae018ee503 52690db9863f 4290f3030f91 870780867cef eef33479958b 74743b5ce1c9 c9ad94973fb8 e1e4005a3078 7ddfc5c807f8',
	'rukavychka': '12dbcafe9387 5d1ad2fbfd58 8193a4642f9d 2da9cb9f1915 9b7d5df4cdf6 f2a58432804f 9997fe9ab7b4 4ea4d2ce33b8 22b284aa6b59 72cee2eb25da 9dd59782f68f aaedbc1c7263 19f5d0555208 ba656d29518d e496f4cd6f39 0f61496b3c59 150f1498f029 918858a23df1',
	'pan-kotskyi': '1b4abd43d21b 7abaff7c30d9 3510b63c145f 99161f37e9ad b6c8222cfec3 91c5aa212753 10f9eb5ba04e 5716fe102a35 f1443116abfb f88655ad5f8d d2675bd93e13 a0ba1f815386 1797f7265d2d 285e9a4f4aa4 3845c98445c2 69281377fb13 a3fa511cd391 1ad8444c05d9 ea7571d6a837 35441447fb46 3e13d57161c3 5b2e534113e5 42dc5d04e9e0',
	'koza-dereza': '8db37b04943e 0ba984a873bd bbcdd3c5a626 7ed382116d68 1fd7244db2c8 7ed382116d68 487e2a621842 8cd1607dc85c 9d3a6bbf581e 29a5a99acacb b6fd2c713dba 711cb11fc500 66a442b42bf6 da3e4770bf36 af2fa7970a66 1ac87b1664d7 343484a7fab6 d5feeef7e0bd ddae1407dd3c bc3a6363c51f 8fc85c2fc835',
	'solomianyi-bychok': 'e57fcaf01e82 8948ca3b10fb 0734ce5df7c9 ae2e223f20c5 5e3ced6e45cd 1adfdbcb13c0 543e5ada1539 6e1194505d64 8dffb437b607 f9561776aba3 3396a9ce51e2 eb47a01e84dd 856afa8f1b84 e1cb2cd3a3ac 7fab22e573ff c30ff8c27927 3372f4550d61 4c8e97c7394f 1400ebc2ca88 794248d3d99e 9db7607c2afa 24f7f77af139 a82751d59830 bc6cd2b3b883 2e7955cd62f1 0053a717117c',
	'telesyk': 'e0018661fa79 5052584d69a5 f39dc537bc0b 0d13f7bd6da3 a2ccef1d7165 691643b55de1 45fddf709fd7 9c31af3014de f56b667972ed 1cf117485c9c c6f249c4fa73 65d396b27b04 1cab608b85a7 2b4f600a7a10 377b7b115208 be854ab78af6 610e1bde8e33 97cebf02759d 22f9e9350809 da2097b4a20d 14a9017d27d3 27cb0d520e7c 0bf02cbff13e 7ef654464714 4cca2b7a11d1 acec9b72ebcd',
	'korzhyk': 'e6ed054ec34a 89da17ee92f2 e8b7fe419710 d61c99d14c77 267c31b25c55 5c6c5ecafdd6 44151a1493e3 f6db377bc644 1353361715d6 ec1fb78e3100 f09a3bf4aec6 f547c8176962 41f0ae2b0510 738e2133c128 9927dc87f68d 197e431972e6 71d2506b2b45 86b355e427ee 86cabf5ae318 cb66378a4133 539b4e9b5ac3 751b924c4989 90591455527c 30ffd85e6e01 55ea9c74f3db 82b097c6ed3b 8f2890a463ab',
	'frozen-thames': '241a271cc64a 4f8c91858daf 65595dadd98e d8cd1e9a2cdc 3f9adbdc12b2 908bc581b887 abb68a1b4a09',
	'a-letter-about-chernihiv': '6d6da8054af4 618ac683ab2d fe4608894f67 eddcc5f53e24 d0f5f8eceddc eae07338fd6d cd51bcc3d033',
	'life-in-a-flat': 'f6822a165989 062026c7dcad 185ce4c720c5 7a1ae60117f8 5f1ae1abbc56 c82a6d45407f',
	'life-in-a-house': '37d9b91d2bd2 738b68b0a16d b26963fc07c2 ef386851e626 ec0dff07f021',
	'chinese-style-chicken': 'b3b96258a78b f0479babcc36 74aeecc66c1d',
	'the-day-i-felt-happy': 'ba4ce10f8a1d e9fc607605ee 464b3a52b711 da37974e0aa9 4f957094a56b',
	'a-programmers-diary': 'e856627d9b1f 2f52b7c926ca 01e883cd7fd3 6caf7022a95a 6258735c9cfa 95d1cf4df578 f69db01b2bcc ca21320f39ec 5770c9c167e9 177b0dba74fc 498e2ff04828 9431af758ea7 7a6a7504b2d9 ab63f7d0bc65 b07f8299877e',
	'two-summits': '3a6e5e61d00c 0c8afe253f29 a9011b5ed430 8b35d80a62df 5d35b350eedc 1211bbe70cfa ccc0cde7e190 33aceae0a169 3960b5bdc863 90034c4e1e6b fa71127de941 8113313b1508 dcbf6d4a4b7e'
};

/** The sound of each page or paragraph of a text, in order; none for a text the voice does not read. */
export const readAloud = (text: string): string[] =>
	Object.hasOwn(FILES, text) ? FILES[text].split(' ').map((name) => `/audio/read/${name}.mp3`) : [];
