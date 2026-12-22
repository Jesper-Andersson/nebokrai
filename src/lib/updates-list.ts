// Every entry of /updates, read from src/lib/updates/ when the site is built.
// Apart from updates.ts because only Vite knows import.meta.glob: the tests run
// updates.ts on Node and read the same files from the disk.
import { fromFiles, type Entry } from '#lib/updates.ts';

export const UPDATES = fromFiles(
	import.meta.glob<Entry>('./updates/*.json', { eager: true, import: 'default' })
);
