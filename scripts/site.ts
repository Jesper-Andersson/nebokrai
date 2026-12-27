// The built site, run on this computer as Cloudflare runs it (`wrangler dev`),
// for the scripts that ask it for pages (smoke.ts, note-pages.ts). Its
// dictionary is a copy of the nebokrai.db in the repo root, with empty
// databases beside it, all in a folder of its own under .output, so nobody's
// local accounts are touched. On GitHub the dictionary is the small one
// (data/test_dictionary.py).
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const WRANGLER = 'node_modules/wrangler/bin/wrangler.js';

/** Say what went wrong and end the script. */
export const stop = (why: string): never => {
	console.error(why);
	process.exit(1);
};

/** Start the site with its databases in `state`, which is emptied first, and wait until it answers. It ends with the script. */
export async function startSite(state: string, port: number): Promise<{ base: string; site: ChildProcess }> {
	if (!existsSync('nebokrai.db')) stop('nebokrai.db is missing: python3 data/test_dictionary.py unpack nebokrai.db');
	if (!existsSync('.wrangler/deploy/config.json')) stop('The site is not built: npm run build');
	const base = `http://localhost:${port}`;
	const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1' };
	rmSync(state, { recursive: true, force: true });
	// Wrangler names the file of a local database itself, so it makes an empty one first and that is then replaced.
	execFileSync(process.execPath, [WRANGLER, 'd1', 'execute', 'DB', '--local', '--persist-to', state, '--command', 'SELECT 1'], { env });
	const folder = join(state, 'v3/d1/miniflare-D1DatabaseObject');
	const made = readdirSync(folder).filter((file) => /^[0-9a-f]{64}\.sqlite/.test(file));
	const target = made.find((file) => file.endsWith('.sqlite')) ?? stop(`Wrangler made no database in ${folder}`);
	for (const file of made) rmSync(join(folder, file));
	copyFileSync('nebokrai.db', join(folder, target));

	const site = spawn(process.execPath, [WRANGLER, 'dev', '--port', String(port), '--persist-to', state], { env });
	process.on('exit', () => site.kill());
	let log = '';
	site.stdout.on('data', (chunk) => (log += chunk));
	site.stderr.on('data', (chunk) => (log += chunk));
	for (let tries = 0; ; tries++) {
		if (await fetch(base).then((answer) => answer.ok, () => false)) break;
		if (tries === 60 || site.exitCode !== null) stop(`The site did not start:\n${log}`);
		await new Promise((done) => setTimeout(done, 500));
	}
	return { base, site };
}
