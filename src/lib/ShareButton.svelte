<!-- Passes a word's page on: a share sheet on a phone, a copied address and a
     message that says so with a mouse (share.ts). -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { mergeProps } from 'bits-ui';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import { passOn } from '#lib/share.ts';
	import Icon from './Icon.svelte';
	import Tip from './Tip.svelte';
	import { useToasts } from './toasts.ts';

	let {
		path,
		headword,
		size = 18
	}: { /** The page's address on this site, e.g. /word/knyha */ path: string; headword: string; size?: number } =
		$props();

	const settings = useSettings();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	async function share() {
		const done = await passOn(location.origin + linkTo(path), `${headword} · ${m.meta.site}`);
		if (done) toaster.addToast({ data: { title: m.toast[done], ...(done === 'copied' && { headword }) } });
	}
</script>

<Tip label={m.card.share}>
	{#snippet trigger(props)}
		<button
			{...mergeProps(props, { onclick: () => void share() })}
			type="button"
			class="ui-icon-btn"
			aria-label={m.card.share}
		>
			<Icon name="share" {size} />
		</button>
	{/snippet}
</Tip>
