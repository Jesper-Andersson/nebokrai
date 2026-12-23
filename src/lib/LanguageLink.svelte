<!-- The page in the other language, named in that language: in the header, and
     at the foot of every page. It was in the settings menu alone, three
     presses away behind "Reading", and nothing on the way there said
     "language" (2026-12). People look for it at the top right:
     https://www.nngroup.com/articles/language-switching-ecommerce/

     `short` cuts the name to its first letters on a phone, where the header
     has no room for all of it beside the weekly goal. A screen reader still
     gets the whole name. -->
<script lang="ts">
	import { pageIn, readIn } from '#lib/link.ts';
	import { useSettings, type Lang } from '#lib/settings.ts';

	let { short = false, class: className }: { short?: boolean; class?: string } = $props();

	const settings = useSettings();
	const NAMES: Record<Lang, [whole: string, cut: string]> = { uk: ['Українська', 'Укр'], en: ['English', 'Eng'] };
	let other = $derived<Lang>(settings.lang === 'uk' ? 'en' : 'uk');

	function switchLanguage(event: MouseEvent) {
		// A new tab opens the address itself (leavesUkrainian in address.ts)
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		void readIn(other);
	}
</script>

<!-- A plain link, so that a crawler and a reader without scripts can follow it too -->
<a class={className} href={pageIn(other)} lang={other} hreflang={other} aria-label={short ? NAMES[other][0] : undefined} onclick={switchLanguage}
	>{#if short}<span class="whole">{NAMES[other][0]}</span><span class="cut">{NAMES[other][1]}</span>{:else}{NAMES[other][0]}{/if}</a
>

<style>
	.cut {
		display: none;
	}

	@media (max-width: 600px) {
		.whole {
			display: none;
		}

		.cut {
			display: inline;
		}
	}
</style>
