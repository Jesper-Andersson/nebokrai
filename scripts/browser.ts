// An installed Chrome or Edge, run without a window and driven through its
// debugging port, for the scripts that look at pages (shots.ts, smoke.ts). It
// needs no dependency: Node has the WebSocket.
// https://chromedevtools.github.io/devtools-protocol/
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BROWSERS = [
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	// Before Chromium: Ubuntu lets Google's package start its sandbox, and on
	// GitHub's runner the Chromium beside it stopped with "No usable sandbox"
	'/usr/bin/google-chrome',
	'/usr/bin/chromium'
];

/** The browser at `path`, or an installed one; undefined when there is none. */
export function findBrowser(path?: string): string | undefined {
	return (path ? [path] : BROWSERS).find((candidate) => existsSync(candidate));
}

type Params = Record<string, any>;

interface Message {
	id?: number;
	method?: string;
	params?: Params;
	result?: Params;
	error?: { message: string };
}

export interface Page {
	/** Ask the page's debugger for something and wait for the answer. */
	send(method: string, params?: Record<string, unknown>): Promise<Params>;
	/** Listen for one kind of event. A second listener for it takes the first one's place. */
	on(method: string, listener: (params: Params) => void): void;
	/** Close the browser and delete its profile. */
	close(): Promise<void>;
}

/** Start the browser with an empty profile, and wait for the address of its debugging port. */
async function launch(browser: string) {
	const profile = mkdtempSync(join(tmpdir(), 'nebokrai-browser-'));
	const chrome = spawn(browser, [
		'--headless=new',
		'--remote-debugging-port=0',
		`--user-data-dir=${profile}`,
		'--hide-scrollbars',
		'--no-first-run',
		// Chrome refuses to start its sandbox for root, which a container often runs as
		...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
		'about:blank'
	]);
	// Whatever goes wrong later, no browser without a window is left running.
	process.on('exit', () => chrome.kill());

	// The browser prints the address when it is ready.
	let printed = '';
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		const endpoint = await new Promise<string>((resolve, reject) => {
			chrome.stderr.on('data', (chunk: Buffer) => {
				printed += chunk;
				const found = /DevTools listening on (ws:\/\/\S+)/.exec(printed);
				if (found) resolve(found[1]);
			});
			chrome.on('error', reject);
			chrome.on('exit', () => reject(new Error(`The browser stopped before it was ready:\n${printed}`)));
			timer = setTimeout(() => reject(new Error(`The browser did not start within 20 seconds:\n${printed}`)), 20_000);
		});
		return { chrome, profile, endpoint };
	} catch (error) {
		// Not asked to close, as it may not be listening
		chrome.kill('SIGKILL');
		throw error;
	} finally {
		clearTimeout(timer);
	}
}

/** Start the browser and open one page in it. */
export async function openBrowser(browser: string): Promise<Page> {
	// Once more if it does not start: on GitHub's runner Chrome said nothing for
	// 20 seconds (23 December 2026), which held up a release and says nothing of the site.
	const { chrome, profile, endpoint } = await launch(browser).catch((error: Error) => {
		console.warn(`${error.message}\nStarting it once more.`);
		return launch(browser);
	});

	const socket = new WebSocket(endpoint);
	await new Promise((resolve, reject) => {
		socket.onopen = resolve;
		socket.onerror = reject;
	});

	let lastId = 0;
	const answers = new Map<number, { resolve: (result: Params) => void; reject: (err: Error) => void }>();
	const listeners = new Map<string, (params: Params) => void>();
	socket.onmessage = (event) => {
		const message: Message = JSON.parse(String(event.data));
		if (message.id === undefined) return listeners.get(message.method ?? '')?.(message.params ?? {});
		const waiting = answers.get(message.id);
		answers.delete(message.id);
		if (message.error) waiting?.reject(new Error(message.error.message));
		else waiting?.resolve(message.result ?? {});
	};

	let sessionId: string | undefined;
	const send: Page['send'] = (method, params = {}) => {
		const id = ++lastId;
		socket.send(JSON.stringify({ id, method, params, sessionId }));
		return new Promise((resolve, reject) => answers.set(id, { resolve, reject }));
	};
	const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
	({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));

	return {
		send,
		on: (method, listener) => void listeners.set(method, listener),
		async close() {
			// Asked to close, the browser ends its helpers too. Killed, it left them
			// writing in the profile while that was being deleted.
			const gone = new Promise((resolve) => chrome.on('exit', resolve));
			sessionId = undefined;
			void send('Browser.close');
			await Promise.race([gone, new Promise((resolve) => setTimeout(resolve, 5000).unref())]);
			chrome.kill();
			try {
				rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
			} catch {
				// A folder left among the temporary files is not worth failing for
			}
		}
	};
}
