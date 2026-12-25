<!-- "Report a problem". Sends to /api/report, which stores the report in the
     private reports database (src/lib/server/reports.ts) and announces it by email. When the server
     has a Turnstile secret, the form carries Cloudflare's bot check and
     sends its token along (src/lib/Turnstile.svelte). -->
<script lang="ts">
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { SEND_WAIT_MS } from '#lib/ask.ts';
	import { linkTo } from '#lib/link.ts';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import Turnstile from '#lib/Turnstile.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { REPORT_KINDS, type ReportKind } from '#lib/report.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** The kinds that are about a word's entry, which "What should it be?" fits */
	const WORD_KINDS: (ReportKind | null)[] = ['meaning', 'stress', 'forms', 'missing', 'example'];
	// svelte-ignore state_referenced_locally
	let kind = $state<ReportKind | null>(data.kind);
	let message = $state('');
	let email = $state('');
	let sent = $state(false);
	let sending = $state(false);
	let showError = $state(false);
	// Why sending failed, if it did.
	let failure = $state<'too_many' | 'check' | 'email' | 'failed' | null>(null);
	let mailbox: HTMLInputElement | undefined = $state();
	let messageBox: HTMLTextAreaElement | undefined = $state();
	let firstKind: HTMLInputElement | undefined = $state();
	// The bot check's token, once Cloudflare is satisfied, and the box itself
	let token = $state<string | null>(null);
	let check = $state<Turnstile>();
	// Honeypot: hidden from people, so only bots fill it in.
	let website = $state('');

	const wiktionary = (word: string) => `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}#Ukrainian`;

	// Everything the report would carry. Shown to the reporter after sending,
	// so nothing goes out that they haven't seen.
	let payload = $derived({
		kind,
		message: message.trim(),
		email: email.trim() || null,
		entry: data.entry ? { id: data.entry.id, word: data.entry.word, pos: data.entry.pos } : null,
		query: data.query || null,
		page: fromPage()
	});

	// The page on this site the reporter came from, if any.
	function fromPage(): string | null {
		if (typeof document === 'undefined' || !document.referrer) return null;
		try {
			const url = new URL(document.referrer);
			return url.origin === location.origin ? url.pathname + url.search : null;
		} catch {
			return null;
		}
	}

	// The page stays in place when it is come to again, from the footer of the
	// thank-you or for another word: the form is then a new one. Not in the
	// other language, where the report being written goes on.
	afterNavigate(({ from, to, type }) => {
		if (type === 'enter' || from?.route.id !== to?.route.id) return;
		if (!sent && from?.url.search === to?.url.search) return;
		reset();
		kind = data.kind;
	});

	const focus = (heading: HTMLElement) => heading.focus();

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (sending) return;
		if (!kind || !message.trim()) {
			showError = true;
			(kind ? messageBox : firstKind)?.focus();
			return;
		}
		if (data.turnstile && !token) {
			failure = 'check';
			return;
		}
		sending = true;
		failure = null;
		try {
			const res = await fetch('/api/report', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ...payload, entry: data.entry?.id ?? null, website, turnstile: token }),
				signal: AbortSignal.timeout(SEND_WAIT_MS)
			});
			if (res.status === 429) failure = 'too_many';
			else if (res.ok) sent = true;
			else {
				const { error } = await res.json();
				failure = error === 'bot_check' ? 'check' : error === 'invalid_email' ? 'email' : 'failed';
			}
		} catch {
			failure = 'failed';
		} finally {
			sending = false;
			// The token went with this send and works once: whatever went
			// wrong, the next try needs a new one
			if (failure) check?.reset();
		}
		if (failure !== 'email') return;
		await tick();
		mailbox?.focus();
	}

	function reset() {
		message = '';
		sent = false;
		showError = false;
		failure = null;
	}
</script>

<TextPage title={m.report.title} description={m.meta.report}>
	{#if sent}
		<section class="thanks" aria-live="polite">
			<!-- The form that had the focus is gone -->
			<h2 tabindex="-1" {@attach focus}>{m.report.thanks}</h2>
			<p>{m.report.thanksBody}</p>

			{#if (data.entry && !data.ownEntry) || (kind === 'missing' && data.query)}
				<p>{m.report.fixUpstream}</p>
				<ul class="upstream">
					{#if data.entry && data.noPage}
						<li><a href={wiktionary(data.entry.word)} rel="noopener">{m.report.addToWiktionary(data.entry.word)}</a></li>
					{:else if data.entry}
						<li><a href={wiktionary(data.entry.word)} rel="noopener">{m.report.onWiktionary(data.entry.word)}</a></li>
					{:else}
						<li><a href={wiktionary(data.query)} rel="noopener">{m.report.addToWiktionary(data.query)}</a></li>
					{/if}
				</ul>
			{/if}

			<details>
				<summary>{m.report.preview}</summary>
				<pre>{JSON.stringify(payload, null, 2)}</pre>
			</details>

			<!-- The way back to what the report was about, so the page is not an end -->
			<p class="onward">
				{#if data.entry}
					<a class="ui-btn ui-btn-primary" href={linkTo(wordPath(data.entry.word))}>{m.report.toWord}</a>
				{:else if data.query}
					<a class="ui-btn ui-btn-primary" href={linkTo(`/?q=${encodeURIComponent(data.query)}`)}>{m.word.back}</a>
				{:else}
					<a class="ui-btn ui-btn-primary" href={linkTo('/')}>{m.nav.dictionary}</a>
				{/if}
				<button type="button" class="ui-btn" onclick={reset}>{m.report.another}</button>
			</p>
		</section>
	{:else}
		<form onsubmit={submit} novalidate>
			{#if data.entry || data.query}
				<p class="context">
					<span class="muted">{m.report.contextLabel}</span>
					{#if data.entry}
						<Headword text={data.entry.headword} size="sm" tag="b" />
						<Grammar pos={data.entry.pos} inline />
					{:else}
						{m.report.contextQuery(data.query)}
					{/if}
				</p>
			{/if}

			<fieldset>
				<legend>{m.report.kindLegend}</legend>
				<div class="kinds">
					{#each REPORT_KINDS as k, i (k)}
						<label class="ui-chip">
							<input type="radio" name="kind" value={k} bind:group={kind}
								aria-describedby={showError && !kind ? 'report-error' : undefined} {@attach (node) => { if (!i) firstKind = node; }} />
							{m.report.kinds[k]}
						</label>
					{/each}
				</div>
			</fieldset>

			<label class="field" for="report-message">
				<span>{WORD_KINDS.includes(kind) ? m.report.messageLabel : m.report.messageLabelOther}</span>
				<textarea
					id="report-message"
					class="ui-field"
					rows="4"
					maxlength="2000"
					bind:this={messageBox}
					bind:value={message}
					placeholder={kind ? m.report.placeholders[kind] : m.report.placeholders.other}
					aria-invalid={showError && !message.trim()}
					aria-describedby={showError && kind && !message.trim() ? 'report-error' : undefined}
				></textarea>
			</label>

			<label class="field" for="report-email">
				<span>{m.report.emailLabel}</span>
				<input id="report-email" class="ui-field" type="email" autocomplete="email" bind:value={email} bind:this={mailbox}
					aria-invalid={failure === 'email'} aria-describedby={failure === 'email' ? 'report-failure' : undefined} />
				<small class="muted">{m.report.emailHint}</small>
			</label>

			<!-- Honeypot: hidden from people and screen readers -->
			<div class="trap" aria-hidden="true">
				<label>Website <input type="text" name="website" tabindex="-1" autocomplete="off" bind:value={website} /></label>
			</div>

			{#if data.turnstile}
				<div class="check">
					<Turnstile bind:this={check} bind:token sitekey={data.turnstile} />
					<small class="muted">{m.report.checkNote}</small>
				</div>
			{/if}

			{#if showError && (!kind || !message.trim())}
				<p class="error" id="report-error" role="alert">{kind ? m.report.required : m.report.noKind}</p>
			{/if}
			{#if failure}
				<p class="error" id="report-failure" role="alert">
					{failure === 'email' ? m.report.badEmail : failure === 'too_many' ? m.report.tooMany : failure === 'check' ? m.report.check : m.report.failed}
				</p>
			{/if}

			<button type="submit" class="ui-btn ui-btn-primary" aria-disabled={sending} aria-busy={sending}>
				{sending ? m.report.sending : m.report.send}
			</button>
		</form>
	{/if}
</TextPage>

<style>
	.trap {
		position: absolute;
		left: -10000px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}

	form {
		display: grid;
		gap: 1.1rem;
		margin-top: 1rem;
	}

	.context {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.1rem 0.5rem;
		margin: 0;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* A browser gives it 2px at the sides, which put it out of line with the other labels */
	legend {
		padding: 0;
	}

	legend,
	.field > span {
		margin-bottom: 0.4rem;
		font-weight: 700;
	}

	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	/* The radio buttons stay for keyboard and screen readers; the chips show the choice */
	.kinds input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.field {
		display: grid;
		gap: 0.3rem;
	}

	.check {
		display: grid;
		gap: 0.3rem;
	}

	textarea {
		resize: vertical;
	}

	.error {
		margin: 0;
		color: var(--stress);
		font-weight: 600;
	}

	/* A button is as wide as its words, not as the form */
	button {
		justify-self: start;
	}

	.thanks {
		display: grid;
		gap: 0.5rem;
	}

	.thanks h2 {
		margin-top: 0.5rem;
	}

	.onward {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.5rem 0 0;
	}

	.upstream {
		margin: 0;
		padding-left: 1.2rem;
	}

	details {
		margin-top: 0.5rem;
	}

	summary {
		color: var(--muted);
		cursor: pointer;
	}

	pre {
		overflow-x: auto;
		margin: 0.5rem 0 0;
		padding: 0.6rem 0.8rem;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
		font-size: var(--text-sm);
	}
</style>
