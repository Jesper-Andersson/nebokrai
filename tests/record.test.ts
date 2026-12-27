// Run with: npm test
//
// Recording oneself: what a take ends as, and that the microphone is let go
// of however it ends.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LONGEST_MS, recorder } from '../src/lib/record.ts';

/** A microphone, and the machine that records from it. */
function studio(sound = 'sound') {
	const mic = { open: false };
	const stream = { getTracks: () => [{ stop: () => (mic.open = false) }] } as unknown as MediaStream;
	const machine = {
		state: 'inactive',
		mimeType: 'audio/webm',
		start() {
			machine.state = 'recording';
			machine.onstart?.();
		},
		stop() {
			machine.state = 'inactive';
			queueMicrotask(() => {
				machine.ondataavailable?.({ data: new Blob([sound]) });
				machine.onstop?.();
			});
		}
	} as any;
	return {
		mic,
		machine,
		open: async () => ((mic.open = true), stream),
		create: () => machine as MediaRecorder
	};
}
const named = (name: string) => Object.assign(new Error(name), { name });

test('a take is what was said until Stop, and the microphone closes with it', async () => {
	const { mic, ...browser } = studio();
	const one = recorder(browser);
	const take = await one.record(() => {
		assert.ok(mic.open);
		one.stop();
	});
	assert.ok(take instanceof Blob);
	assert.equal(await take.text(), 'sound');
	assert.equal(take.type, 'audio/webm');
	assert.ok(!mic.open);
});

test('a forgotten Stop comes by itself', async (t) => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const { mic, ...browser } = studio();
	const take = await recorder(browser).record(() => queueMicrotask(() => t.mock.timers.tick(LONGEST_MS)));
	assert.ok(take instanceof Blob);
	assert.ok(!mic.open);
});

test('a take called off is nothing, and the microphone closes', async () => {
	const { mic, ...browser } = studio();
	const one = recorder(browser);
	assert.equal(await one.record(() => one.cancel()), null);
	assert.ok(!mic.open);
});

test('leaving while the browser still asks opens no microphone afterwards', async () => {
	for (const way of ['stop', 'cancel'] as const) {
		const { mic, open, create } = studio();
		let allow = () => {};
		const asked = new Promise<void>((resolve) => (allow = resolve));
		const one = recorder({ open: () => asked.then(open), create });
		const take = one.record(() => assert.fail('it was called off'));
		one[way]();
		assert.equal(await take, null);
		allow();
		await new Promise((resolve) => setTimeout(resolve));
		assert.ok(!mic.open);
	}
});

test('no recording says why', async () => {
	for (const [name, reason] of [['NotAllowedError', 'blocked'], ['NotFoundError', 'missing'], ['NotReadableError', 'failed']]) {
		const one = recorder({ open: () => Promise.reject(named(name)), create: studio().create });
		assert.equal(await one.record(() => {}), reason);
	}
	// A browser without the microphone's API at all throws before it promises
	const old = recorder({ open: () => { throw new TypeError('undefined'); }, create: studio().create });
	assert.equal(await old.record(() => {}), 'failed');
	// Node has no microphone, as the browsers inside some apps have none
	assert.equal(await recorder().record(() => {}), 'unsupported');
	const { mic, ...silent } = studio('');
	const one = recorder(silent);
	assert.equal(await one.record(() => one.stop()), 'failed');
	const broken = studio();
	assert.equal(await recorder({ open: broken.open, create: () => { throw named('NotSupportedError'); } }).record(() => {}), 'failed');
	assert.ok(!broken.mic.open && !mic.open);
});

test('the site lets its own pages use the microphone, and play what they recorded', () => {
	const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
	assert.match(read('src/hooks.server.ts'), /microphone=\(self\)/);
	assert.match(read('vite.config.ts'), /'media-src': \[[^\]]*'blob:'/);
});
