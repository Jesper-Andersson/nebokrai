// Draw static/og.png, the picture a chat or a social network shows beside a
// link to the site itself; every other page's is drawn by the site when it is
// asked for (src/routes/picture). Both are drawn by src/lib/picture/draw.ts:
// run this again after a change there.
//   npm run og-image
import { readFileSync, writeFileSync } from 'node:fs';
import { messagesFor } from '../src/lib/i18n.ts';
import { drawPicture } from '../src/lib/picture/draw.ts';
import { readFont } from '../src/lib/picture/font.ts';
import { pagePicture } from '../src/lib/picture/pages.ts';

const font = (name: string) => readFont(new Uint8Array(readFileSync(`src/lib/assets/zakon/ttf/${name}.ttf`)).buffer);
const png = await drawPicture(pagePicture(messagesFor('en'), '/')!, { bold: font('Zakon-Bold'), regular: font('Zakon-Regular') }, 'en');
writeFileSync('static/og.png', png!);
console.log(`static/og.png written, ${Math.round(png!.length / 1024)} KB.`);
