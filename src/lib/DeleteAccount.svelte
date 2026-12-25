<!-- Delete account: there to be found, not to be pressed by mistake. At the
     foot of the settings menu and on the Saved page, for a visitor who is
     signed in. -->
<script lang="ts">
	import { page } from '$app/state';
	import { accountHeader } from '#lib/ask.ts';
	import { linkTo } from '#lib/link.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dropOwner } from '#lib/unsent.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));
	let failed = $state(false);

	async function deleteAccount() {
		if (!confirm(m.account.deleteConfirm)) return;
		const id: string | null = page.data.user?.id ?? null;
		const res = await fetch('/api/account', { method: 'DELETE', headers: accountHeader(id) }).catch(() => null);
		if (!res?.ok) {
			failed = true;
			return;
		}
		review.accountDeleted();
		if (id) dropOwner(() => localStorage, id);
		location.href = linkTo('/');
	}
</script>

<button type="button" class="quiet" onclick={deleteAccount}>{m.account.delete}</button>
{#if failed}<p role="alert">{m.account.deleteFailed}</p>{/if}

<style>
	.quiet {
		min-height: 24px;
		justify-self: start;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 3px;
		opacity: 0.8;
		cursor: pointer;
	}

	p {
		margin: 0;
		font-size: var(--text-sm);
	}
</style>
