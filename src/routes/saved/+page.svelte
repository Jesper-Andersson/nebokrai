<!-- The visitor's saved words. The list comes from the browser (saved.svelte.ts),
     which keeps it in step with the account when signed in; the stressed
     headwords and meanings are then asked from /api/words/summary. The Export
     menu (Bits UI DropdownMenu) downloads all of the list, the ticked words or
     the words not exported before, as a file built in src/lib/export.ts from
     /api/words/cards, or as an Anki deck that keeps the progress
     (src/lib/anki-package.ts). The same menu sends them straight into Anki through
     AnkiConnect (src/lib/anki-connect.ts). With lists (src/lib/lists.ts), a
     row of chips above the words shows one list at a time, and the export
     then takes its words from the list in view.
     On top is the way into practice, with how far the words have got: it stood
     under the rows until 2026-12-21, and with 200 words saved that was 25
     screens down on a phone. Its three counts are also a filter, and a box
     finds a word by its letters or its meaning (src/lib/saved-view.ts).
     /saved/offline shows this page without a connection, to read and not to
     change (`offline` below). -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { DropdownMenu } from 'bits-ui';
	import { flushSync, onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { listPath } from '#lib/lists.ts';
	import AccountPanel from '#lib/AccountPanel.svelte';
	import LoginButton from '#lib/LoginButton.svelte';
	import AnkiSettingsDialog from '#lib/AnkiSettings.svelte';
	import {
		ANKI_CONNECT_PAGE, AnkiError, DEFAULT_SETTINGS, browserInvoke, readSettings, sendToAnki, type AnkiSettings,
		type SendResult
	} from '#lib/anki-connect.ts';
	import { download } from '#lib/download.ts';
	import { READLANG_MAX, exportFile, type ExportFormat } from '#lib/export.ts';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { wordPath } from '#lib/search/slug.ts';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import ListPicker from '#lib/ListPicker.svelte';
	import MeaningPicker from '#lib/MeaningPicker.svelte';
	import SaveButton from '#lib/SaveButton.svelte';
	import ShareList from '#lib/ShareList.svelte';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_SAVED, OFFLINE_SAVED, standsFor } from '#lib/offline.ts';
	import OfflineNote from '#lib/OfflineNote.svelte';
	import { OFFLINE_REVIEW } from '#lib/review/offline.ts';
	import { keepMeanings, keptMeanings } from '#lib/saved-kept.ts';
	import { messagesFor, posLabel } from '#lib/i18n.ts';
	import { MAX_LIST_NAME, SUMMARY_MAX, type SavedWord } from '#lib/saved.ts';
	import { plan } from '#lib/review/cards.ts';
	import { isWebKit } from '#lib/webkit.ts';
	import { WORTH_KEEPING, mayForget, thisBrowser } from '#lib/review/forget.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { PROGRESS, finds, progressOf, type Progress } from '#lib/saved-view.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import type { WordSummary } from '#lib/search/word.ts';
	import { fetchWordCards } from '#lib/word-cards.ts';
	import { useSettings } from '#lib/settings.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';
	import { underHeader } from '#lib/under-header.ts';

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));
	let uk = $derived(settings.lang === 'uk');
	/** Without a connection (/saved/offline): nothing here can be changed, exported or looked up. */
	const { offline } = review;
	/** The flashcards are kept as well, so these words can be practised. */
	let flashcards = $state(!offline);
	onMount(() => {
		if (offline) void caches.match(OFFLINE_REVIEW, { ignoreVary: true }).then((kept) => (flashcards = !!kept)).catch(() => {});
	});
	// Kept from the first word on: before that there is nothing to read on a train
	$effect(() => {
		if (!offline && saved.items.length) untrack(() => void askToKeep(KEEP_SAVED).catch(() => {}));
	});
	let atRisk = $state(false);
	onMount(() => {
		atRisk = !offline && !!page.data.providers?.length && mayForget(thisBrowser());
	});
	let warn = $derived(atRisk && saved.items.length >= WORTH_KEEPING);
	// The sign-in callback sends the visitor to /saved with ?login=failed.
	let loginFailed = $derived(page.url.searchParams.get('login') === 'failed');

	let summaries = $state.raw(new Map<string, WordSummary>());
	// Words already asked about, so a word with no entry is not asked for again.
	const asked = new Set<string>();

	$effect(() => {
		// A word whose meaning was changed, here or on another device, is asked for again
		const keyOf = (w: string) => `${w}\n${saved.meaningOf(w) ?? ''}`;
		const missing = saved.items.map((i) => i.word).filter((w) => !asked.has(keyOf(w)));
		if (!missing.length) return;
		for (const w of missing) asked.add(keyOf(w));
		/** What was kept, for words that nothing better is known of. */
		const fromKept = async () => {
			const kept = await keptMeanings(missing, (word) => saved.meaningOf(word));
			summaries = new Map([...kept, ...summaries]);
		};
		if (offline) return void fromKept();
		void (async () => {
			for (let i = 0; i < missing.length; i += SUMMARY_MAX) {
				const words = missing.slice(i, i + SUMMARY_MAX);
				const asking = new Map(words.map((word) => [word, saved.meaningOf(word)]));
				const res = await fetch('/api/words/summary', {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ words, meanings: saved.meaningsOf(words) })
				}).catch(() => null);
				// On failure what was kept is shown, or the plain words; they are asked again on the next visit.
				if (!res?.ok) return fromKept();
				const found: WordSummary[] = (await res.json()).words;
				summaries = new Map([...summaries, ...found.map((s) => [s.word, s] as const)]);
				void keepMeanings(asking, found, () => saved.ownWords());
			}
		})();
	});

	const formats: ExportFormat[] = ['anki', 'csv', 'readlang', 'json'];

	// The list in view, by its id; null shows every saved word. It is the
	// page's address (/saved?list=…), so the "Saved to Їжа" message can link
	// to a list and Back returns to the one before. Looked up each time, so a
	// list deleted in another tab falls back to all the words.
	let filter = $derived(page.url.searchParams.get('list'));
	let current = $derived(saved.lists.find((list) => list.id === filter) ?? null);
	// The words of the list in view: practice, the counts and the export work on these.
	let inView = $derived.by(() => {
		if (!current) return saved.items;
		const inList = new Set(current.words);
		return saved.items.filter((item) => inList.has(item.word));
	});

	// How far each word has got, from the flashcards. The time is taken once:
	// a word does not change its state while the page is read.
	const now = Date.now();
	onMount(() => void review.load());
	let progress = $derived(
		new Map(inView.map((item) => [item.word, progressOf(review.cards.get(item.word), now)] as const)));
	let counts = $derived.by(() => {
		const n: Record<Progress, number> = { new: 0, learning: 0, known: 0 };
		for (const state of progress.values()) n[state] += 1;
		return n;
	});
	/** A share of the bar in per cent; a single word still shows as a sliver. */
	const share = (n: number) => (n ? Math.max(1.5, (n / inView.length) * 100) : 0);
	// What the button leads to: the review of these words alone, planned as /review plans it
	let today = $derived(
		plan(review.cards, inView.map((item) => item.word), review.settings.new_per_day, now, undefined, true, review.related));
	let due = $derived(today.learning.length + today.due.length);

	// The rows can be narrowed to one state and to what is typed. The ticks
	// work on `shown`, so a word out of sight is never removed by a tick on it.
	let only = $state<Progress | null>(null);
	let query = $state('');
	/** With this few words the eye is faster than a search box. */
	const SEARCH_FROM = 10;
	let narrowed = $derived(only !== null || query.trim() !== '');
	let shown = $derived(
		narrowed
			? inView.filter((item) =>
				(only === null || progress.get(item.word) === only)
				&& finds(query, item.word, summaries.get(item.word)?.glosses))
			: inView);

	function showAll() {
		only = null;
		query = '';
	}

	// The rows are put on the page a few at a time. Each has a tooltip and a
	// list picker of its own, and 1,500 of them built in one go froze the tab
	// for two seconds. The first batch fills a screen and more; the next comes
	// only when the visitor scrolls near the end of the rows, since many never
	// read that far. Only the rows wait: the counts, the ticks and the export
	// work on every word. A change of list or search starts again from the first batch.
	const ROW_BATCH = 50;
	let rowCount = $derived.by(() => {
		void filter;
		void only;
		void query;
		return ROW_BATCH;
	});
	let rows = $derived(shown.length > rowCount ? shown.slice(0, rowCount) : shown);

	// On paper every row is there: with 120 words in a list, a teacher's printed
	// page ended after the 50th and did not say so. Drawn at once, because the
	// browser takes its picture as soon as this returns.
	// Afterwards as many as before and the same word in view: the sheets are
	// shorter than the page, and the browser had moved up to where they end.
	let onScreen = ROW_BATCH;
	let place = 0;
	const allRows = () => {
		if (rowCount === Infinity) return;
		onScreen = rowCount;
		place = scrollY;
		flushSync(() => (rowCount = Infinity));
	};
	const screenRows = () => {
		rowCount = onScreen;
		requestAnimationFrame(() => scrollTo({ top: place, behavior: 'instant' }));
	};

	// On a mark after the last row: add a batch when it comes within a screen
	// or so of view. The mark is made anew for each batch (the {#key} below),
	// so one that is still in view afterwards, on a tall screen or after a
	// jump to the end, asks again.
	function moreRows(node: HTMLElement) {
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) rowCount += ROW_BATCH;
			},
			{ rootMargin: '800px' }
		);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	// Which words an export takes: all of them, the ticked ones, or the ones
	// this browser has not exported before (saved.svelte.ts remembers those).
	type Scope = 'all' | 'selected' | 'fresh';
	const scopes: Scope[] = ['all', 'selected', 'fresh'];
	let scope = $state<Scope>('all');
	const ticked = new SvelteSet<string>();
	// From the words shown, so a word removed while ticked is not counted
	let selected = $derived(shown.filter((item) => ticked.has(item.word)));
	// Silent until the first tick, then "0 selected" too when the last is unticked
	let everTicked = $state(false);
	$effect(() => {
		if (ticked.size) everTicked = true;
	});
	let fresh = $derived(inView.filter((item) => saved.exportedAt(item.word) === undefined));
	const inScope = (s: Scope) => (s === 'selected' ? selected : s === 'fresh' ? fresh : inView);

	// The likeliest wish each time the menu opens: the ticked words if there
	// are any, else what is new since the last export, else everything.
	function onMenuOpen(open: boolean) {
		if (!open) return;
		scope = selected.length ? 'selected' : fresh.length && fresh.length < inView.length ? 'fresh' : 'all';
	}

	function tickAll(all: boolean) {
		if (all) for (const item of shown) ticked.add(item.word);
		else ticked.clear();
	}

	/** The account refused a change to many words: say so, or that the login has run out. */
	function refused(title: string) {
		if (saved.expired) toaster.addToast({ closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } });
		else toaster.addToast({ data: { title } });
	}

	// The ticked words leave together, with one message that brings them all back
	function removeSelected() {
		const { removed, answer } = saved.removeWords(selected.map((item) => item.word));
		if (!removed.items.length) return;
		for (const { word } of removed.items) ticked.delete(word);
		const shown = toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.savedPage.removed(removed.items.length),
				undo: () => void saved.restoreWords(removed).then((ok) => {
					if (!ok) refused(m.savedPage.notRestored);
				})
			}
		});
		// The account refused and the words are back: take back "removed"
		void answer.then((ok) => {
			if (ok) return;
			toaster.removeToast(shown.id);
			refused(m.toast.notRemoved);
		});
	}

	/** The box with the link to the list in view is open (ShareList.svelte). */
	let sharing = $state(false);
	/** Closed again, the button that opened it takes the focus back. */
	let shared = false;
	const takeBack = (button: HTMLElement) => {
		if (shared) button.focus();
		shared = false;
	};

	let renaming = $state(false);
	let newName = $state('');
	let nameTaken = $state(false);

	function view(id: string | null) {
		const path = id === null ? '/saved' : listPath(id);
		void goto(linkTo(offline ? path.replace('/saved', OFFLINE_SAVED) : path), { reset: false });
	}

	// Whichever way the list in view changes (a chip, a link, Back): a tick on
	// a word that is no longer on the page would be exported unseen.
	$effect(() => {
		void filter;
		untrack(() => {
			ticked.clear();
			renaming = false;
			sharing = false;
			showAll();
		});
	});

	function startRenaming() {
		newName = current?.name ?? '';
		nameTaken = false;
		renaming = true;
	}

	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (!current) return;
		const result = saved.renameList(current.id, newName);
		nameTaken = result === 'taken';
		if (result === 'ok') renaming = false;
	}

	// At once, with Undo in the message, as removing a word is: the words stay saved either way.
	function deleteCurrent() {
		const gone = current && saved.deleteList(current.id);
		if (!gone) return;
		view(null);
		toaster.addToast({ closeDelay: UNDO_DELAY, data: { title: m.lists.deleted(gone.name), undo: () => void saved.restoreList(gone) } });
	}

	// The rename box opens ready to be typed over
	function focusAll(node: HTMLInputElement) {
		node.focus();
		node.select();
	}

	const dateFormat = $derived(
		new Intl.DateTimeFormat(uk ? 'uk' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
	);
	let exporting = $state(false);
	// What to say under the buttons after an Anki export: the file needs one
	// more step from the visitor, and a send has a result or a reason it failed.
	type AnkiNote =
		| { kind: 'file' }
		| { kind: 'deck' }
		// A Readlang file. `words` is everything the export was asked for, kept
		// as it was then, and the file just downloaded held words[from..to).
		// Readlang takes 200 words per file, so a longer list goes out in parts,
		// the next one a button away. Not by "Not exported yet": that is empty
		// once the words have gone out in any other format.
		| { kind: 'readlang'; words: SavedWord[]; from: number; to: number }
		| { kind: 'sent'; result: SendResult; deck: string }
		| { kind: 'error'; error: AnkiError };
	let ankiNote = $state.raw<AnkiNote | null>(null);
	// The box that says it: a heading, then a line of text or steps to follow
	type Notice = {
		tone: 'ok' | 'info' | 'error';
		title: string;
		body?: string;
		steps?: string[];
		/** Offer the add-on's page, or the settings, as the way out */
		addon?: boolean;
		settings?: boolean;
		/** Trying again can't help */
		final?: boolean;
		/** The label of a button for the next Readlang file */
		next?: string;
	};
	let notice = $derived.by((): Notice | null => {
		if (!ankiNote) return null;
		if (ankiNote.kind === 'file') return { tone: 'info', title: m.export.ankiFile, body: m.export.ankiHint };
		if (ankiNote.kind === 'deck') return { tone: 'info', title: m.export.ankiFile, body: m.export.ankiDeckHint };
		if (ankiNote.kind === 'readlang') {
			const { words, from, to } = ankiNote;
			const total = words.length;
			if (total <= READLANG_MAX) return { tone: 'info', title: m.export.readlangFile, body: m.export.readlangHint };
			return {
				tone: 'info',
				title: m.export.readlangFile,
				body: `${m.export.readlangHint} ${m.export.readlangPart(from + 1, to, total)}`,
				next: to < total ? m.export.readlangNext(to + 1, Math.min(to + READLANG_MAX, total)) : undefined
			};
		}
		if (ankiNote.kind === 'sent') {
			const { added, updated, unchanged } = ankiNote.result;
			return { tone: 'ok', title: m.export.ankiSent.title(ankiNote.deck), body: m.export.ankiSent.body(added, updated, unchanged) };
		}
		const { reason, message } = ankiNote.error;
		if (reason === 'unreachable' && isWebKit(navigator.userAgent)) return { tone: 'error', ...m.export.ankiError.blocked, final: true };
		// Nothing answered: most likely the add-on is not there yet, so offer it
		if (reason === 'unreachable') return { tone: 'error', ...m.export.ankiError.unreachable, addon: true };
		if (reason === 'failed') return { tone: 'error', title: m.export.ankiError.failed.title, body: message };
		return { tone: 'error', ...m.export.ankiError[reason], settings: reason === 'setup' };
	});

	// Everything a card holds, for the words in scope (or these words). A list
	// that could not be fetched whole throws: half a deck would look like a
	// finished one.
	async function cardsInScope(items: SavedWord[] = inScope(scope)) {
		const cards = await fetchWordCards(items.map((item) => item.word), (words) => saved.meaningsOf(words));
		// Saved order, newest first. A word with no entry any more is left out.
		const rows = items.flatMap((item) => {
			const card = cards.get(item.word);
			return card ? [{ ...card, saved_at: item.saved_at }] : [];
		});
		if (!rows.length) throw new Error('nothing to export');
		return rows;
	}

	// `partial`: only some of the words in scope went out (one Readlang file),
	// so the rest of the ticked ones stay ticked for the next file.
	function afterExport(words: string[], partial = false) {
		void saved.markExported(words);
		if (scope !== 'selected') return;
		if (partial) for (const word of words) ticked.delete(word);
		else ticked.clear();
	}

	// Where a send puts the words (the deck, the note type, tags). Kept in this
	// browser only: Anki is on this computer, so the choices belong here too.
	const ANKI_SETTINGS_KEY = 'anki-settings';
	let ankiSettings = $state.raw<AnkiSettings>(DEFAULT_SETTINGS);
	let settingsOpen = $state(false);
	$effect(() => {
		try {
			ankiSettings = readSettings(JSON.parse(localStorage.getItem(ANKI_SETTINGS_KEY) ?? 'null'));
		} catch {
			// No storage, or something else's text under the key: the defaults stand
		}
	});

	function saveAnkiSettings(settings: AnkiSettings) {
		ankiSettings = settings;
		// The trouble the box was about may be gone now
		if (ankiNote?.kind === 'error') ankiNote = null;
		try {
			localStorage.setItem(ANKI_SETTINGS_KEY, JSON.stringify(settings));
		} catch {
			// Private window: the choice lasts until the page is left
		}
	}

	// Straight into Anki on this computer. What went wrong is said under the
	// buttons, not in a toast: the visitor has something to do about it.
	async function sendToAnkiApp() {
		if (exporting) return;
		exporting = true;
		ankiNote = null;
		try {
			const rows = await cardsInScope();
			const result = await sendToAnki(rows, (pos) => posLabel(m, pos), browserInvoke, ankiSettings);
			ankiNote = { kind: 'sent', result, deck: ankiSettings.deck };
			afterExport(rows.map((row) => row.word));
		} catch (error) {
			if (error instanceof AnkiError) ankiNote = { kind: 'error', error };
			else toaster.addToast({ data: { title: m.export.failed } });
		} finally {
			exporting = false;
		}
	}

	// Build the file here and hand it to the browser as a download.
	async function exportAs(format: ExportFormat) {
		if (format === 'readlang') return readlangPart(inScope(scope), 0);
		if (exporting) return;
		exporting = true;
		try {
			const rows = await cardsInScope();
			const file = exportFile(format, rows, (pos) => posLabel(m, pos), new Date());
			download(file.name, file.type, file.text);
			ankiNote = format === 'anki' ? { kind: 'file' } : null;
			afterExport(rows.map((row) => row.word));
		} catch {
			toaster.addToast({ data: { title: m.export.failed } });
		} finally {
			exporting = false;
		}
	}

	// The deck that opens in Anki with each word's progress on it
	async function exportDeck() {
		if (exporting) return;
		exporting = true;
		try {
			// Both before the first word is written: the cards may still be on
			// their way from the account, and every word would go out as new
			const [rows, { downloadAnkiDeck }] = await Promise.all([
				cardsInScope(), import('#lib/anki-download.ts'), review.load()
			]);
			// The first exchange with the account failed: asked once more
			if (!review.hasCopy) await review.sync();
			if (!review.hasCopy) throw new Error('no progress yet');
			await downloadAnkiDeck('nebokrai-saved', rows, review.cards, (pos) => posLabel(m, pos));
			ankiNote = { kind: 'deck' };
			afterExport(rows.map((row) => row.word));
		} catch {
			toaster.addToast({ data: { title: m.export.failed } });
		} finally {
			exporting = false;
		}
	}

	// One Readlang file: up to READLANG_MAX of `words`, starting at `from`.
	// A list in several parts numbers its files (…-readlang-2.csv), so the
	// browser does not name the second one "(1)".
	async function readlangPart(words: SavedWord[], from: number) {
		if (exporting || from >= words.length) return;
		exporting = true;
		try {
			const to = Math.min(from + READLANG_MAX, words.length);
			const rows = await cardsInScope(words.slice(from, to));
			const file = exportFile('readlang', rows, (pos) => posLabel(m, pos), new Date());
			const part = words.length > READLANG_MAX ? `-${from / READLANG_MAX + 1}` : '';
			download(file.name.replace(/\.csv$/, `${part}.csv`), file.type, file.text);
			ankiNote = { kind: 'readlang', words, from, to };
			afterExport(rows.map((row) => row.word), to < words.length);
		} catch {
			toaster.addToast({ data: { title: m.export.failed } });
		} finally {
			exporting = false;
		}
	}

	function nextReadlangPart() {
		if (ankiNote?.kind === 'readlang') void readlangPart(ankiNote.words, ankiNote.to);
	}
</script>

<PageMeta title="{m.pageTitle.saved} · {m.meta.site}" description={m.meta.saved} />

<svelte:window onbeforeprint={allRows} onafterprint={screenRows} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">
			<!-- A printed list is headed by its own name, which on the screen is the chip pressed -->
			<span class={{ 'no-print': current }}>{m.pageTitle.saved}</span>
			{#if current}<span class="on-paper">{current.name}</span>{/if}
		</h1>
		{#if saved.ready && saved.items.length}<span class="ui-badge no-print">{saved.items.length}</span>{/if}
		<!-- Files and Anki: needed now and then, so out of the way of the words -->
		{#if saved.ready && saved.items.length && !offline}
			<DropdownMenu.Root onOpenChange={onMenuOpen}>
				<DropdownMenu.Trigger class="ui-btn transfer" disabled={exporting} aria-label={m.savedPage.transfer} title={m.savedPage.transfer}>
					<Icon name="download" size={16} />
					<span class="name">{exporting ? m.export.working : m.savedPage.transfer}</span>
				</DropdownMenu.Trigger>
				<DropdownMenu.Portal>
					<DropdownMenu.Content class="ui-popover ui-menu" align="end" sideOffset={6} collisionPadding={8}>
						<DropdownMenu.RadioGroup value={scope} onValueChange={(value) => (scope = value as Scope)}>
							<DropdownMenu.GroupHeading class="ui-menu-heading">
								{current ? m.lists.whichIn(current.name) : m.export.which}
							</DropdownMenu.GroupHeading>
							{#each scopes as s (s)}
								<!-- Stays open: the choice of file comes next -->
								<DropdownMenu.RadioItem
									class="ui-menu-item"
									value={s}
									disabled={!inScope(s).length}
									closeOnSelect={false}
								>
									{m.export.scope[s]}
									<span class="ui-menu-count">{inScope(s).length}</span>
								</DropdownMenu.RadioItem>
							{/each}
						</DropdownMenu.RadioGroup>
						<DropdownMenu.Separator class="ui-menu-separator" />
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading class="ui-menu-heading">{m.export.as}</DropdownMenu.GroupHeading>
							<DropdownMenu.Item class="ui-menu-item" onSelect={exportDeck}>{m.export.ankiDeck}</DropdownMenu.Item>
							{#each formats as format (format)}
								<DropdownMenu.Item class="ui-menu-item" onSelect={() => exportAs(format)}>
									{m.export[format]}
								</DropdownMenu.Item>
							{/each}
						</DropdownMenu.Group>
						<DropdownMenu.Separator class="ui-menu-separator" />
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading class="ui-menu-heading">{m.export.send}</DropdownMenu.GroupHeading>
							<DropdownMenu.Item class="ui-menu-item" onSelect={sendToAnkiApp}>
								{m.export.ankiSend}
								<span class="ui-menu-note">{m.export.ankiNeeds}</span>
							</DropdownMenu.Item>
							<DropdownMenu.Item class="ui-menu-item" onSelect={() => (settingsOpen = true)}>
								{m.export.ankiSettings.open}
								<span class="ui-menu-note">{m.export.ankiSettings.deck}: {ankiSettings.deck}</span>
							</DropdownMenu.Item>
						</DropdownMenu.Group>
						<DropdownMenu.Separator class="ui-menu-separator" />
						<DropdownMenu.Item class="ui-menu-item">
							{#snippet child({ props })}
								<a {...props} href={linkTo('/import?to=list')}>{m.review.imports.list}</a>
							{/snippet}
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Portal>
			</DropdownMenu.Root>
		{/if}
	</header>

	{#if offline}
		<!-- `busy`: a list being read is not to jump back to its top when the line returns; the link is there -->
		<div class="offline no-print">
			<OfflineNote
				icon="bookmark" busy back={linkTo(standsFor(page.url, OFFLINE_SAVED))}
				works={m.savedPage.offline.works} link={m.savedPage.offline.open}
			/>
		</div>
	{/if}

	{#if loginFailed}
		<p class="notice" role="alert">
			{uk ? 'Не вдалося увійти. Спробуйте ще раз.' : 'Logging in didn’t work. Try again.'}
		</p>
	{/if}

	{#if saved.ready && !saved.items.length}
		<div class="empty">
			<Icon name="bookmark" size={28} />
			<p>
				{review.away ? m.account.away : offline ? m.savedPage.offline.none : uk
					? 'Поки нічого не збережено. Натисніть закладку біля слова, щоб зберегти його.'
					: 'Nothing is saved yet. Press the bookmark on a word to save it.'}
			</p>
			{#if offline}{:else if review.away}<LoginButton />{:else}<a class="ui-btn" href={linkTo('/')}>{m.nav.dictionary}</a>{/if}
		</div>
	{:else if saved.ready}
		<!-- Mounted from the start: a status region that appears along with its text is often not read out -->
		<div class="no-print" role="status">
			{#if notice}
				<div class="anki-note" data-tone={notice.tone}>
					<span class="mark"><Icon name={notice.tone === 'error' ? 'x' : 'check'} size={14} /></span>
					<div>
						<p class="title">{notice.title}</p>
						{#if notice.body}<p>{notice.body}</p>{/if}
						{#if notice.steps}
							<ol>
								{#each notice.steps as step (step)}<li>{step}</li>{/each}
							</ol>
						{/if}
						{#if notice.next}
							<div class="note-actions">
								<button type="button" class="ui-btn primary" disabled={exporting} onclick={nextReadlangPart}>
									<Icon name="download" size={16} />
									{notice.next}
								</button>
							</div>
						{/if}
						{#if notice.tone === 'error' && !notice.final}
							<div class="note-actions">
								{#if notice.addon}
									<a class="ui-btn primary" href={ANKI_CONNECT_PAGE} target="_blank" rel="noopener noreferrer">
										{m.export.ankiGet} <span aria-hidden="true">↗</span>
									</a>
								{/if}
								{#if notice.settings}
									<button type="button" class="ui-btn primary" onclick={() => (settingsOpen = true)}>
										{m.export.ankiSettings.title}
									</button>
								{/if}
								<button type="button" class="ui-btn" disabled={exporting} onclick={sendToAnkiApp}>
									{m.export.ankiRetry}
								</button>
							</div>
						{/if}
					</div>
				</div>
			{/if}
		</div>
		{#if saved.lists.length}
			<div class="lists no-print" role="group" aria-label={m.lists.heading}>
				<button type="button" class="ui-chip" aria-pressed={!current} onclick={() => view(null)}>
					{m.lists.all} <span class="count">{saved.items.length}</span>
				</button>
				{#each saved.lists as list (list.id)}
					<button type="button" class="ui-chip" aria-pressed={current?.id === list.id} onclick={() => view(list.id)}>
						{list.name} <span class="count">{list.words.length}</span>
					</button>
				{/each}
			</div>
		{/if}
		{#if current && renaming}
			<form class="list-tools no-print" onsubmit={rename}>
				<input
					class="ui-field"
					type="text"
					maxlength={MAX_LIST_NAME}
					autocomplete="off"
					aria-label={m.lists.name}
					bind:value={newName}
					oninput={() => (nameTaken = false)}
					use:focusAll
				/>
				<button type="submit" class="ui-btn ui-btn-primary" disabled={!newName.trim()}>{m.lists.save}</button>
				<button type="button" class="ui-btn" onclick={() => (renaming = false)}>{m.lists.cancel}</button>
				{#if nameTaken}<p class="problem" role="alert">{m.lists.taken}</p>{/if}
			</form>
		{:else if current && sharing}
			<ShareList
				name={current.name}
				words={inView.map((item) => item.word)}
				onclose={() => {
					shared = true;
					sharing = false;
				}}
			/>
		{:else if current && !offline}
			<div class="list-tools">
				{#if inView.length}
					<button type="button" class="ui-btn" onclick={() => (sharing = true)} {@attach takeBack}>
						<Icon name="share" size={16} /> {m.lists.share}
					</button>
				{/if}
				<button type="button" class="ui-btn" onclick={startRenaming}>{m.lists.rename}</button>
				<button type="button" class="ui-btn" onclick={deleteCurrent}>{m.lists.delete}</button>
			</div>
		{/if}

		{#if !inView.length}
			<p class="no-words">{m.lists.empty}</p>
		{:else}
			<section class="ui-card practice no-print" aria-busy={!review.ready}>
				<p class="today">
					{#if !review.ready}
						–
					{:else if due || today.fresh.length}
						{[due && m.savedPage.due(due), today.fresh.length && m.savedPage.fresh(today.fresh.length)].filter(Boolean).join(' · ')}
					{:else}
						{m.review.nothingToday}
					{/if}
				</p>
				<!-- These words alone: /review with no address goes through the common words too -->
				{#if flashcards}
					<a class="ui-btn ui-btn-primary" href={linkTo(`/review?${current ? `list=${current.id}` : 'deck=saved'}&start=today`)}>
						{m.review.practise}
					</a>
				{/if}
				<div class="bar" aria-hidden="true">
					<i class="known" style:width="{share(counts.known)}%"></i>
					<i class="learning" style:width="{share(counts.learning)}%"></i>
				</div>
				<!-- What the bar counts, and a press shows only those words -->
				<div class="states" role="group" aria-label={m.savedPage.filter}>
					{#each PROGRESS as state (state)}
						<button
							type="button"
							class="ui-chip"
							aria-pressed={only === state}
							disabled={!counts[state] && only !== state}
							onclick={() => (only = only === state ? null : state)}
						>
							{@render mark(state)}
							{m.savedPage.progress[state]} <span class="count">{counts[state]}</span>
						</button>
					{/each}
				</div>
			</section>

			{#if inView.length > SEARCH_FROM || query}
				<div class="find no-print">
					<Icon name="search" size={16} />
					<input
						class="ui-field"
						type="search"
						autocomplete="off"
						autocapitalize="off"
						spellcheck="false"
						placeholder={m.savedPage.find}
						aria-label={m.savedPage.find}
						bind:value={query}
					/>
				</div>
			{/if}
			<!-- Always there, so that a change in it is read out -->
			<p class="found no-print" class:ui-sr-only={!narrowed} role="status">
				{#if narrowed}{shown.length ? m.savedPage.found(shown.length) : m.savedPage.noMatch}{/if}
			</p>
			{#if narrowed}<button type="button" class="all no-print" onclick={showAll}>{m.savedPage.showAll}</button>{/if}
		{/if}
		{#if shown.length}
			{#if !offline}
				<div class="toolbar no-print" class:active={selected.length > 0} {@attach underHeader(selected.length > 0)}>
					<label class="select-all">
						<input
							type="checkbox"
							checked={selected.length === shown.length}
							indeterminate={selected.length > 0 && selected.length < shown.length}
							onchange={(event) => tickAll(event.currentTarget.checked)}
						/>
						{m.export.selectAll}
						{#if selected.length}<span>· {m.export.selectedCount(selected.length)}</span>{/if}
					</label>
					{#if selected.length}
						<span class="chosen">
							<ListPicker variant="button" words={selected.map((item) => item.word)} />
							<button type="button" class="ui-btn" onclick={removeSelected}>{m.savedPage.remove}</button>
						</span>
					{/if}
				</div>
				<!-- A ticked box says only "checked"; this says how many are now chosen -->
				<p class="ui-sr-only" role="status">{everTicked ? m.export.selectedCount(selected.length) : ''}</p>
			{/if}
			<ul class={['ui-card list', { read: offline }]}>
				{#each rows as item (item.word)}
					{@const summary = summaries.get(item.word)}
					{@const exportedAt = saved.exportedAt(item.word)}
					<li>
						{#if !offline}
							<input
								class="no-print"
								type="checkbox"
								aria-label={m.export.select(item.word)}
								checked={ticked.has(item.word)}
								onchange={(event) => (event.currentTarget.checked ? ticked.add(item.word) : ticked.delete(item.word))}
							/>
						{/if}
						<Headword text={summary?.headword ?? item.word} size="sm" href={offline ? undefined : wordPath(item.word)} />
						<!-- As a dictionary runs an entry on: the word, what it is, what it means -->
						<span class="glosses">
							{#if summary}<Grammar pos={summary.pos} inline /> <span lang="en">{summary.glosses.join('; ')}</span>
								{#if summary.entries && !offline}<span class="no-print"><MeaningPicker shown={summary} entries={summary.entries} /></span>{/if}{/if}
							<!-- Its lists, other than the one in view; on a handout they are nobody's business -->
							{#each saved.listsOf(item.word) as list (list.id)}
								{#if list.id !== current?.id}<span class="ui-badge no-print">{list.name}</span>{/if}
							{/each}
						</span>
						<span class="end no-print">
							{#if review.ready}
								{@const state = progress.get(item.word) ?? 'new'}
								<span class="state" title={m.savedPage.state[state]}>
									{@render mark(state)}
									<span class="ui-sr-only">{m.savedPage.state[state]}</span>
								</span>
							{/if}
							{#if exportedAt !== undefined}
								<span class="exported" title={m.export.exportedOn(dateFormat.format(exportedAt))}>
									<Icon name="check" size={16} />
									<span class="ui-sr-only">{m.export.exported}</span>
								</span>
							{/if}
							{#if !offline}<SaveButton word={item.word} headword={summary?.headword ?? item.word} />{/if}
						</span>
					</li>
				{/each}
			</ul>
			{#if rows.length < shown.length}
				{#key rowCount}<div class="more-rows" use:moreRows></div>{/key}
			{/if}
		{/if}

	{/if}

	<AnkiSettingsDialog bind:open={settingsOpen} settings={ankiSettings} onsave={saveAnkiSettings} />

	<!-- Just logged out, with nothing saved since: the empty page above has said it all, and the button -->
	{#if !offline && (!review.away || saved.items.length)}
		<section class="account no-print">
			{#if !saved.signedIn}
				<p>
					<!-- In a browser that deletes them after a week away, that is said and not that they stay (review/forget.ts) -->
					{warn ? m.account.forget.text : uk
						? 'Збережені слова є лише в цьому браузері: якщо очистити його дані, слова зникнуть.'
						: 'Your saved words are only in this browser, and clearing its data deletes them.'}
				</p>
			{/if}
			<AccountPanel />
		</section>
	{/if}
</div>

<!-- A ring that fills: new, learning, known. Told apart by shape, not by colour alone. -->
{#snippet mark(state: Progress)}
	<svg class="ring" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
		<circle cx="6" cy="6" r="4.75" fill={state === 'known' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.5" />
		{#if state === 'learning'}<path d="M6 1.25a4.75 4.75 0 0 0 0 9.5z" fill="currentColor" />{/if}
	</svg>
{/snippet}

<style>
	.page {
		padding-top: var(--page-top);
	}

	/* While rows are still to come, the browser must not hold the page still
	   around what is under them. After a change of list from far down, the
	   screen shows the footer; kept in place as each batch pushed it down, it
	   took the screen along, the mark stayed in view and every row was built
	   after all. Rows are only ever added below, so nothing above jumps. */
	:global(html:has(.more-rows)) {
		overflow-anchor: none;
	}

	header {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 1rem;
	}

	header :global(.transfer) {
		margin-left: auto;
	}

	p {
		margin: 0;
	}

	.empty {
		display: grid;
		justify-items: center;
		gap: 0.9rem;
		padding: 2.5rem 1.25rem;
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius-lg);
		/* Half see-through, so the box still shows over a background photo */
		background: color-mix(in srgb, var(--surface) 55%, transparent);
		color: var(--on-page);
		text-align: center;
	}

	.empty p {
		max-width: 26rem;
	}

	.list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.list li {
		display: grid;
		grid-template-columns: auto minmax(7rem, 13rem) minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.1rem 1rem;
		padding: 0.45rem 0.5rem 0.45rem 1.1rem;
	}

	input[type='checkbox'] {
		width: 1.05rem;
		height: 1.05rem;
		margin: 0;
		accent-color: var(--accent);
		cursor: pointer;
	}

	/* One chip for every word and one per list; the one in view is filled */
	.lists {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.75rem;
	}

	.lists .ui-chip {
		gap: 0.4rem;
		max-width: 100%;
		overflow-wrap: anywhere;
		text-align: start;
	}

	/* How many words: quieter than the name, in whichever colour the chip has */
	.count {
		font-weight: 500;
		opacity: 0.75;
	}

	/* What can be done to the list in view, or the box that renames it */
	.list-tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.9rem;
	}

	.list-tools .ui-field {
		width: min(18rem, 100%);
		padding-block: 0.4rem;
	}

	.problem {
		flex-basis: 100%;
		color: var(--stress);
		font-size: var(--text-sm);
	}

	.no-words {
		max-width: 30rem;
		color: var(--on-page);
	}

	/* "Select all" and, once a word is ticked, the button that sorts the
	   ticked words into lists. As tall as that button from the start, so the
	   words do not jump when it appears. */
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		min-height: 2.3rem;
		margin-block: 0.4rem 0.5rem;
	}

	/* With words ticked it comes along down the rows, so that what can be done
	   to them is never a scroll away */
	.toolbar.active {
		position: sticky;
		z-index: 10;
		padding: 0.4rem 0.5rem 0.4rem 0;
		border-radius: var(--radius-md);
		background: var(--panel);
	}

	.chosen {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.glosses .ui-badge {
		/* On its right: on its left it set a list's name in from the text when it began a line */
		margin-right: 0.3rem;
		vertical-align: 0.1em;
	}

	/* Lined up with the boxes of the list under it */
	.select-all {
		display: flex;
		align-items: center;
		gap: 1rem;
		width: fit-content;
		margin: 0 0 0 calc(1.1rem + 1px);
		color: var(--on-page);
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.select-all span {
		margin-left: -0.6rem;
	}

	.end {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	/* A tick on a word that has been exported from this browser */
	.exported {
		display: inline-flex;
		color: var(--muted);
	}

	/* Without a connection there is no box to tick before the word */
	.list.read {
		margin-top: 0.75rem;
	}

	.list.read li {
		grid-template-columns: minmax(7rem, 13rem) minmax(0, 1fr) auto;
		padding-right: 1.1rem;
	}

	.offline {
		max-width: var(--prose);
		margin-bottom: 1rem;
	}

	.list li + li {
		border-top: 1px solid var(--border);
	}

	.glosses {
		color: var(--ink-2);
	}

	.on-paper {
		display: none;
	}

	/* The way into practice, over everything that can be done to the words */
	.practice {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.75rem 1rem;
		margin-bottom: 0.9rem;
		padding: 0.9rem 1.1rem;
	}

	.today {
		font-size: var(--text-lg);
		font-weight: 700;
	}

	.bar,
	.states {
		grid-column: 1 / -1;
	}

	/* As the decks' bars on /review */
	.bar {
		display: flex;
		height: 0.4rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--ink) 12%, transparent);
	}

	.known {
		background: var(--accent);
	}

	.learning {
		background: color-mix(in srgb, var(--accent) 45%, var(--surface));
	}

	.states {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.states .ui-chip {
		gap: 0.4rem;
	}

	.states .ui-chip:disabled {
		color: var(--muted);
		cursor: default;
	}

	.ring {
		flex: none;
	}

	.state {
		display: inline-flex;
		padding: 0.25rem;
		color: var(--accent);
	}

	.find {
		position: relative;
		max-width: 24rem;
		color: var(--muted);
	}

	.find > :global(svg) {
		position: absolute;
		top: 50%;
		left: 0.75rem;
		translate: 0 -50%;
		pointer-events: none;
	}

	.find .ui-field {
		padding-left: 2.3rem;
	}

	.found {
		display: inline-block;
		margin-top: 0.6rem;
		color: var(--on-page);
	}

	.all {
		min-height: 1.5rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		text-decoration: underline;
		cursor: pointer;
	}

	/* What came of an Anki export: a card with a round mark, red when it failed */
	.anki-note {
		display: flex;
		gap: 0.75rem;
		max-width: 38rem;
		margin-bottom: 0.9rem;
		padding: 0.85rem 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.35rem;
		height: 1.35rem;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-ink);
	}

	.anki-note[data-tone='error'] .mark {
		background: var(--stress);
		color: var(--surface);
	}

	.anki-note .title {
		margin-bottom: 0.2rem;
		color: var(--ink);
		font-size: 1rem;
		font-weight: 700;
	}

	.anki-note ol {
		display: grid;
		gap: 0.25rem;
		margin: 0.3rem 0 0;
		padding-left: 1.2rem;
	}

	.note-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.8rem;
	}

	/* The way out of the problem: the one filled button in the box */
	.note-actions .primary {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-ink);
		text-decoration: none;
	}

	.notice {
		margin-bottom: 1rem;
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--stress);
		border-radius: var(--radius-md);
	}

	.account {
		display: grid;
		gap: 0.5rem;
		margin-top: 1.75rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	/* Phones: the meanings go under the word */
	@media (max-width: 600px) {
		header :global(.transfer .name) {
			display: none;
		}

		/* Three chips on one line, and the two buttons for the ticked words */
		.practice {
			padding-inline: 0.8rem;
		}

		.states {
			gap: 0.3rem;
		}

		.states .ui-chip {
			gap: 0.3rem;
			padding-inline: 0.5rem;
		}

		.toolbar.active {
			padding-right: 0;
		}

		.chosen :global(.ui-btn) {
			padding-inline: 0.5rem;
			font-size: var(--text-sm);
		}

		.list li {
			grid-template-columns: auto minmax(0, 1fr) auto;
			column-gap: 0.75rem;
			padding-left: 0.9rem;
		}

		.list.read li {
			grid-template-columns: minmax(0, 1fr) auto;
		}

		.list.read .glosses {
			grid-column: 1 / -1;
		}

		.select-all {
			gap: 0.75rem;
			margin-left: calc(0.9rem + 1px);
		}

		.select-all span {
			margin-left: -0.35rem;
		}

		.glosses {
			grid-row: 2;
			grid-column: 2 / -1;
			padding-bottom: 0.3rem;
		}
	}

	/* A handout: the word and what it means, with no box, bookmark or frame.
	   After the phone's rules, which a small sheet meets too. */
	@media print {
		.on-paper {
			display: inline;
		}

		.list {
			border: 0;
			box-shadow: none;
		}

		.list li,
		.list.read li {
			grid-template-columns: minmax(7rem, 13rem) minmax(0, 1fr);
			align-items: baseline;
			column-gap: 1rem;
			padding: 0.25rem 0;
		}

		.glosses,
		.list.read .glosses {
			grid-row: auto;
			grid-column: auto;
			padding-bottom: 0;
		}
	}
</style>
