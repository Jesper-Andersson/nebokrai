<!-- One Log in button for every place that offers signing in: the top of the
     settings menu, the Saved page and /learn (user, 2026-11-16). With one
     provider set up it goes straight there; with both it opens a short menu
     of the two. Renders nothing where accounts are not set up.

     Each provider is a plain link to /login/{provider}, a server route that
     redirects to the provider, so a full page load. The browser sends this
     page's address as Referer, which brings the visitor back here afterwards
     (src/routes/login/[provider]/+server.ts). -->
<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import { page } from '$app/state';
	import { messagesFor } from '#lib/i18n.ts';
	import type { Provider } from '#lib/server/users.ts';
	import { useSettings } from '#lib/settings.ts';
	import Icon from './Icon.svelte';

	let { primary = false }: { primary?: boolean } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	// From the root layout's load (src/routes/+layout.server.ts)
	let providers = $derived((page.data.providers ?? []) as Provider[]);

	// Signed in, Back past the provider's page showed the page the visitor had
	// left, kept whole by the browser: it still said Log in (2026-12-24). In the
	// Android app Back is the only way there is, and nothing there reloads a page.
	function leave() {
		addEventListener('pageshow', ({ persisted }) => persisted && location.reload(), { once: true });
	}

	const names = { google: 'Google', github: 'GitHub' };
</script>

{#snippet mark(provider: Provider)}
	{#if provider === 'google'}
		<!-- Google's mark keeps its own four colours in both themes -->
		<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
			<path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
			<path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
			<path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
			<path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
		</svg>
	{:else}
		<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
			<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
		</svg>
	{/if}
{/snippet}

{#if providers.length === 1}
	<a
		class={['ui-btn login', { 'ui-btn-primary': primary }]}
		href="/login/{providers[0]}"
		title={m.account.signInWith(names[providers[0]])}
		data-sveltekit-reload
		onclick={leave}
	>
		{m.account.logIn}
	</a>
{:else if providers.length > 1}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger class={['ui-btn login', { 'ui-btn-primary': primary }]}>
			{m.account.logIn}
			<Icon name="chevron-down" size={14} />
		</DropdownMenu.Trigger>
		<DropdownMenu.Portal>
			<DropdownMenu.Content class="ui-popover ui-menu ui-login-menu" align="start" sideOffset={6} collisionPadding={8}>
				{#each providers as provider (provider)}
					<DropdownMenu.Item class="ui-menu-item">
						{#snippet child({ props })}
							<a {...props} href="/login/{provider}" data-sveltekit-reload onclickcapture={leave}>
								{@render mark(provider)}
								{m.account.signInWith(names[provider])}
							</a>
						{/snippet}
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>
{/if}

<style>
	/* The trigger is drawn by Bits UI, so its rule is global too. It keeps its
	   words on one line beside a hint that wraps. */
	:global(.ui-btn.login) {
		flex: none;
		white-space: nowrap;
	}

	/* Bits UI draws the menu at the end of <body>, out of reach of scoped rules */
	:global(.ui-login-menu .ui-menu-item) {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: inherit;
		text-decoration: none;
	}

	:global(.ui-login-menu svg) {
		flex: none;
	}
</style>
