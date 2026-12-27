// Which kept page stands in for which, and a part of a kept sound file
// (src/lib/offline.ts). That the service worker answers with them is tried in a
// browser, with the connection cut (scripts/smoke.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DIALOGUE_IDS, dialoguePath } from '../src/lib/dialogues.ts';
import { OFFLINE_PHRASES, isOfflinePage, partOf, standIn, standsFor } from '../src/lib/offline.ts';
import { MOVING_IDS, MOVING_PATH, repliesPath } from '../src/lib/moving.ts';
import { NUMBER_SET_IDS, numberPath } from '../src/lib/numbers/sets.ts';
import { GROUP_IDS, groupPath, isGroup } from '../src/lib/phrases.ts';
import { WORD_TOPIC_IDS, topicPath } from '../src/lib/word-topics.ts';

test('every phrase group, dialogue, topic, page of numbers and situation of moving is found again behind the kept page', () => {
	const paths = [
		'/dialogues', '/topics', ...GROUP_IDS.map(groupPath), ...DIALOGUE_IDS.map(dialoguePath), ...WORD_TOPIC_IDS.map(topicPath),
		'/numbers', ...NUMBER_SET_IDS.map(numberPath), MOVING_PATH, ...MOVING_IDS.map(repliesPath)];
	for (const path of paths) {
		const kept = standIn(path);
		assert.equal(kept?.page, OFFLINE_PHRASES, path);
		const url = new URL(kept!.address, 'https://nebokrai.app');
		assert.equal(url.pathname, OFFLINE_PHRASES);
		assert.equal(standsFor(url, OFFLINE_PHRASES), path);
	}
	// Its address is not a group's
	assert.ok(!isGroup('offline'));
});

test('the flashcards keep their deck, the saved words their list, and other pages have nothing kept', () => {
	assert.deepEqual(standIn('/review', '?list=a'), { page: '/review/offline', address: '/review/offline?list=a' });
	assert.equal(standsFor(new URL('https://nebokrai.app/review/offline?list=a'), '/review/offline'), '/review?list=a');
	assert.deepEqual(standIn('/saved', '?list=a'), { page: '/saved/offline', address: '/saved/offline?list=a' });
	assert.equal(standsFor(new URL('https://nebokrai.app/saved/offline?list=a'), '/saved/offline'), '/saved?list=a');
	assert.ok(isOfflinePage('/saved/offline') && !isOfflinePage('/saved') && !isOfflinePage(null));
	for (const path of ['/', '/saved/offline', '/word/kava', '/phrases/offline', '/dialogues/cafe/x', '/dialoguesx', '/learn']) assert.equal(standIn(path), null, path);
	// An address made up by someone else leads nowhere but to the phrases
	for (const at of ['//evil.com', 'https://evil.com', '/review', '']) {
		assert.equal(standsFor(new URL(`https://nebokrai.app/phrases/offline?at=${encodeURIComponent(at)}`), OFFLINE_PHRASES), '/phrases', at);
	}
});

test('a player that asks for a part of a sound gets that part', async () => {
	const file = () => new Response('0123456789', { headers: { 'content-type': 'audio/mpeg' } });
	const ask = async (range: string | null) => {
		const answer = await partOf(file(), range);
		return [answer.status, answer.headers.get('content-range'), await answer.text()];
	};
	assert.deepEqual(await ask(null), [200, null, '0123456789']);
	assert.deepEqual(await ask('bytes=0-'), [206, 'bytes 0-9/10', '0123456789']);
	// Safari's first question
	assert.deepEqual(await ask('bytes=0-1'), [206, 'bytes 0-1/10', '01']);
	assert.deepEqual(await ask('bytes=4-99'), [206, 'bytes 4-9/10', '456789']);
	assert.deepEqual(await ask('bytes=-3'), [206, 'bytes 7-9/10', '789']);
	assert.deepEqual(await ask('bytes=10-'), [416, 'bytes */10', '']);
});
