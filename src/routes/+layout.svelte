<!-- The frame every page is drawn in: the header, the page, the footer, the
     corner messages and the radio. It also provides what the pages share
     through context: the settings, the saved words, the radio, the toaster
     and the quick search. -->
<script lang="ts">
	import { localPath } from '#lib/address.ts';
	import { keepChosen, linkTo, pageLang, pagePath } from '#lib/link.ts';
	import '../app.css';
	import { backShutsPanels } from '#lib/back.ts';
	import { onMount, tick, untrack, type Component } from 'svelte';
	import Appeal from '#lib/Appeal.svelte';
	import { askJson, posting } from '#lib/ask.ts';
	import type { WordSummary } from '#lib/search/word.ts';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { Tooltip } from 'bits-ui';
	import logoIcon from '#lib/assets/logo-icon.svg';
	import Footer from '#lib/Footer.svelte';
	import { countPage } from '#lib/hit.ts';
	import Opening from '#lib/Opening.svelte';
	import { NOT_FOUND } from '#lib/stats-sections.ts';
	import Header from '#lib/Header.svelte';
	import { provideRadio } from '#lib/radio.svelte.ts';
	import RadioPlayer from '#lib/RadioPlayer.svelte';
	import { provideQuickSearch } from '#lib/quick-search.svelte.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { provideRevealHint } from '#lib/reveal-hint.svelte.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_PHRASES, KEEP_SAVED, isOfflinePage } from '#lib/offline.ts';
	import { provideReview } from '#lib/review.svelte.ts';
	import { provideSaved } from '#lib/saved.svelte.ts';
	import { catchUp, provideSettings, type Lang } from '#lib/settings.ts';
	import { unstressed } from '#lib/stress.ts';
	import Toasts from '#lib/Toasts.svelte';
	import { provideToasts } from '#lib/toasts.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	// The settings come from cookies on the server; changing them in the
	// settings menu (SettingsMenu.svelte) updates the whole page at once and
	// stores the new cookie.
	// svelte-ignore state_referenced_locally
	const settings = $state({
		...data.settings,
		// The address says it (link.ts)
		get lang() {
			return pageLang();
		}
	});
	provideSettings(settings);

	// Again when the language changes, which `blur` can depend on, and when
	// the visitor comes back to this tab: a theme chosen in another one did
	// not reach it until a reload, and its menu still said the old one.
	// Not while printing, which is always in the light theme (toPaper).
	let printing = false;
	const refresh = () => printing || untrack(() => catchUp(settings));
	$effect(() => {
		void settings.lang;
		refresh();
	});

	let address = $derived(page.url.origin + linkTo(pagePath()));
	/** The page's address in a language, without its parameters */
	const addressIn = (lang: Lang) => page.url.origin + localPath(pagePath(), lang);
	let m = $derived(messagesFor(settings.lang));
	$effect(() => document.documentElement.setAttribute('lang', settings.lang));

	// A page kept for use without a connection cannot know who is signed in, and
	// must not take that for someone having signed out, which would empty this
	// browser's cards.
	const offline = isOfflinePage(page.route.id);

	// Installed as an app, the site is opened wherever its owner is. The phrases
	// are kept from the first time, or it would open on nothing but "You are
	// offline" for whoever had not come across them yet.
	onMount(() => {
		if (!offline && matchMedia('(display-mode: standalone)').matches) void askToKeep(KEEP_PHRASES).catch(() => {});
	});

	// Saved words: read from this browser once the page is running, and synced
	// with the account when signed in (see saved.svelte.ts).
	// svelte-ignore state_referenced_locally
	const saved = provideSaved(data.user?.id ?? null, offline || data.unsure);
	// Flashcard reviews: loaded by the pages that show them, not here.
	// svelte-ignore state_referenced_locally
	provideReview(data.user?.id ?? null, offline, offline || data.unsure);
	onMount(() => void saved.load());

	// What a newly saved word means is kept too, for whoever has the Saved page
	// in this browser (saved-kept.ts). /saved does so itself, and the installed
	// app has the page from the first saved word on. A moment later, as several
	// words are often saved in a row.
	const MEANINGS_AFTER_MS = 3000;
	$effect(() => {
		if (offline || !saved.ready || page.route.id === '/saved') return;
		const any = saved.items.length > 0;
		const timer = setTimeout(() => {
			const app = any && matchMedia('(display-mode: standalone)').matches;
			if (app) void askToKeep(KEEP_SAVED).catch(() => {});
			void import('#lib/saved-kept.ts').then(({ catchUpMeanings }) => catchUpMeanings(
				() => saved.ownWords(), (word) => saved.meaningOf(word),
				async (part) => (await askJson<{ words: WordSummary[] }>('/api/words/summary', posting({ words: part, meanings: saved.meaningsOf(part) }))).words,
				app
			)).catch(() => {});
		}, MEANINGS_AFTER_MS);
		return () => clearTimeout(timer);
	});

	// A button pressed before the scripts had come (src/app.html). The page inside
	// this frame is mounted before the frame is, so it can answer by now. After a
	// tick, when what it read from the browser is drawn: the press is only
	// repeated on a button that still says the same.
	onMount(() => void tick().then(() => window.answerPress?.()));

	// The radio's sound belongs to the frame, not to a page, so it plays on
	// from one page to the next. It is here even while its button is hidden:
	// a word's recording asks it to step aside (see radio.svelte.ts).
	const radio = provideRadio();
	onMount(() => radio.load());

	provideToasts();
	onMount(backShutsPanels);
	provideRevealHint();

	// Count each page shown (src/lib/hit.ts): the first one, and each one
	// reached by a link or Back, which is a later page of the visit and so a
	// person's at once. Not the search page writing the box's text into the
	// address, which is a shallow goto and not a new page. Nor the owner
	// reading the counts on /stats. The path is counted without its language:
	// a word is one row, whichever language it was read in. A page that does not exist is counted as
	// that and not under its address, which could be anything. A word's page
	// with no entries shows a word only VESUM knows, with forms and no meaning
	// (word/[word]/+page.server.ts): its opens are counted, to know which to write.
	afterNavigate((navigation) => {
		if (navigation.type === 'goto' && navigation.shallow) return;
		// Once this navigation is over: it cannot start another inside itself
		setTimeout(keepChosen);
		const entered = navigation.type === 'enter';
		if (pagePath() === '/stats') return countPage(null, entered);
		const noMeaning = page.route.id === '/word/[word]' && page.status === 200 && page.data.entries?.length === 0;
		countPage(page.status === 404 ? NOT_FOUND : pagePath(), entered, noMeaning);
	});

	// Paper is white whatever the screen is: printed from the dark theme, a
	// lesson came out pale grey on nothing, or a black sheet (December 2026).
	// The rest of printing is in app.css.
	let screenTheme: string | null = null;
	function toPaper() {
		printing = true;
		screenTheme = document.documentElement.getAttribute('data-theme');
		document.documentElement.setAttribute('data-theme', 'light');
	}
	function fromPaper() {
		printing = false;
		if (screenTheme) document.documentElement.setAttribute('data-theme', screenTheme);
		else document.documentElement.removeAttribute('data-theme');
	}

	// Words copied off a page lose their stress marks (stress.ts, unstressed).
	// Not in a text box: what the visitor typed there, a stress mark from the
	// on-screen keyboard included, is theirs to copy as it is.
	function copy(event: ClipboardEvent) {
		const target = event.target;
		if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
		const text = getSelection()?.toString() ?? '';
		const plain = unstressed(text);
		if (plain === text || !event.clipboardData) return;
		event.clipboardData.setData('text/plain', plain);
		event.preventDefault();
	}

	// The quick search lives in the header, and a page can open it too.
	provideQuickSearch();

	// In `npm run dev` only: a switch in the corner for changing the text of a
	// page where it stands (src/lib/dev/TextEditor.svelte). Vite writes
	// `false` in the place of import.meta.env.DEV when it builds the site, and
	// then leaves out this line and the file it asks for. `dev` from $app/env
	// is not enough: with it the build still shipped the file.
	let TextEditor = $state.raw<Component | null>(null);
	if (import.meta.env.DEV) {
		onMount(() => void import('#lib/dev/TextEditor.svelte').then((module) => (TextEditor = module.default)));
	}
</script>

<svelte:head>
	<!-- The site's icon is the pair of flashcards from the header. Browsers that
	     can show an SVG icon take the second line; the rest, and anything that
	     asks for /favicon.ico by itself, get static/favicon.ico, which is the
	     same drawing at 16, 32 and 48 pixels. -->
	<link rel="icon" href="/favicon.ico" sizes="32x32" />
	<link rel="icon" href={logoIcon} type="image/svg+xml" />
	<!-- Each page sets its own title and description (PageMeta.svelte); this
	     title is what an error page falls back to. -->
	<title>{m.meta.site}</title>
	<!-- The one address a page is known by: without whatever parameters a
	     link to it carried, so search engines do not list it twice. -->
	<link rel="canonical" href={address} />
	<!-- The same page in each language, for search engines to offer the one a
	     searcher reads. Both pages name both, or the lines are ignored. x-default
	     is for a reader of neither. -->
	{#if page.status === 200}
		<link rel="alternate" hreflang="en" href={addressIn('en')} />
		<link rel="alternate" hreflang="uk" href={addressIn('uk')} />
		<link rel="alternate" hreflang="x-default" href={addressIn('en')} />
	{/if}
	<meta property="og:url" content={address} />
	<meta property="og:site_name" content={m.meta.site} />
	<meta property="og:type" content="website" />
</svelte:head>

<svelte:window onfocus={refresh} onbeforeprint={toPaper} onafterprint={fromPaper} />
<svelte:document oncopy={copy} onvisibilitychange={() => document.hidden || refresh()} />

<Tooltip.Provider delayDuration={350}>
	<div class="frame">
		<!-- The first thing Tab reaches, so a keyboard skips the eight stops of
		     the header (WCAG 2.4.1). Hidden until it has focus. -->
		<a class="skip" href="#main">{m.nav.skip}</a>
		<Header />

		<!-- One fundraiser at a time, until it ends or the visitor closes it
		     (src/lib/appeal.ts). It sits above <main>, so the skip link passes it. -->
		<Appeal />

		<main id="main" tabindex="-1">
			{@render children()}
		</main>

		<!-- Only for those who switched it on in the settings. It stands here,
		     between the page and the footer, because that is where its button
		     comes to rest at the end of a page: over the page's last line, never
		     over or under the footer (RadioPlayer.svelte). It takes no room. -->
		{#if settings.radio === 'on'}
			<RadioPlayer />
		{/if}

		<Footer newest={data.newest} />
	</div>

	<Opening />
	<Toasts />

	{#if TextEditor}<TextEditor />{/if}
</Tooltip.Provider>

<style>
	.frame {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 100dvh;
	}

	/* No side padding here: the search page's coloured band reaches both
	   edges of the window, so each page sets its own. */
	main {
		flex: 1;
		padding-bottom: 3rem;
	}

	/* The skip link lands focus on <main>, which is not a control: no ring round the whole page */
	main:focus {
		outline: none;
	}

	.skip {
		position: absolute;
		z-index: 100;
		top: 0.5rem;
		left: 0.5rem;
		padding: 0.6rem 0.9rem;
		border-radius: var(--radius-md);
		background: var(--surface);
		color: var(--ink);
		font-weight: 700;
		transform: translateY(-200%);
	}

	.skip:focus-visible {
		transform: none;
	}

	/* Over a photo (app.css) the top of the photo is its brightest part, so
	   the page colour is laid over it under the header and fades out 18rem
	   down, about where the search page's box ends. That carries the search
	   page's title on clouds and on blue. */
	:global(:root[data-bg]) main {
		background: linear-gradient(color-mix(in srgb, var(--bg) 50%, transparent), transparent) top / 100%
			18rem no-repeat;
	}
</style>
