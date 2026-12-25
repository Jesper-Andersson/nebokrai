<!-- The tip over the first question of a rule never met (practice/tips.ts):
     an easy sentence with its ending marked, what it means, and the rule in a
     line. The user's pick of 2026-12-17 ("C").

       New rule
       Мама в магазин[і].                    (speaker)
       Mum is in the shop.
       To say where, most nouns after у (or в) end in -і.

     It stays when the question is answered, so nothing under it moves. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { markedParts, parts, type Part } from '#lib/practice/intros.ts';
	import { spoken, type TipExample } from '#lib/practice/tips.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { speak } from '#lib/speak.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	let { example, rule, id }: { example: TipExample; rule: string; id?: string } = $props();

	const uid = $props.id();
	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const radio = useRadio();
	const tellSilent = useTellSilent();
	function hear() {
		const unduck = radio.duck();
		speak(spoken(example.uk), (how) => {
			unduck();
			tellSilent(how);
		});
	}
</script>

{#snippet rich(list: Part[])}{#each list as part, i (i)}{#if part.mark}<b lang="uk">{part.text}</b>{:else if part.uk}<span
				class="uk"
				lang="uk">{part.text}</span
			>{:else}{part.text}{/if}{/each}{/snippet}

<!-- Named by its first line rather than by a label, which would be all that is
     read of it where the question is described by it (`id`) -->
<aside class="tip" {id} aria-labelledby="{uid}-new">
	<p class="label" id="{uid}-new">{m.practice.rule.new}</p>
	<div class="line">
		<p class="sentence" lang="uk">{@render rich(markedParts(example.uk))}</p>
		<button type="button" class="ui-icon-btn" aria-label={m.practice.rule.hear} title={m.practice.rule.hear} onclick={hear}>
			<Icon name="speaker" size={18} />
		</button>
	</div>
	<p class="en" lang="en">{example.en}</p>
	<p class="rule" lang="en">{@render rich(parts(rule))}</p>
</aside>

<style>
	.tip {
		display: grid;
		gap: 0.15rem;
		/* Clear of the rule's "?" in the card's corner (RuleCard.svelte) */
		margin-top: 1.5rem;
		padding: 0.8rem 1rem 0.9rem;
		border-radius: var(--radius-md);
		background: var(--surface-2);
	}

	p {
		margin: 0;
	}

	.label {
		color: var(--muted);
		font-size: var(--text-xs);
	}

	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.sentence,
	.uk {
		font-family: var(--font-reading);
	}

	.sentence {
		font-size: var(--text-xl);
	}

	b {
		color: var(--accent);
		font-family: var(--font-reading);
		font-weight: 700;
	}

	.en {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.rule {
		margin-top: 0.45rem;
		font-size: var(--text-sm);
	}

	/* A short phone (360 × 640): up beside the "?", so that the bar of answers
	   leaves two lines of the sentence in sight */
	@media (max-width: 600px) and (max-height: 700px) {
		.tip {
			margin-top: 0;
			padding-block: 0.55rem 0.6rem;
		}

		.rule {
			margin-top: 0.2rem;
		}
	}
</style>
