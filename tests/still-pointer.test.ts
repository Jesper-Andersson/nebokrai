// Whether the mouse came to a word or the word to the mouse (src/lib/still-pointer.ts),
// with a stand-in for the window it listens to.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const told = new Map<string, (event: { clientX: number; clientY: number }) => void>();
Object.assign(globalThis, {
	window: globalThis,
	addEventListener: (event: string, listener: (event: { clientX: number; clientY: number }) => void) => told.set(event, listener)
});
const { pageMoved } = await import('../src/lib/still-pointer.ts');

test('a word that comes under a resting mouse is told from one the mouse goes to', () => {
	assert.equal(pageMoved({ clientX: 5, clientY: 5 }), false, 'nothing is known of the mouse yet');
	told.get('pointermove')!({ clientX: 40, clientY: 90 });
	assert.equal(pageMoved({ clientX: 40, clientY: 90 }), true);
	assert.equal(pageMoved({ clientX: 41, clientY: 90 }), false);
	told.get('pointerdown')!({ clientX: 10, clientY: 20 });
	assert.equal(pageMoved({ clientX: 10, clientY: 20 }), true);
});
