<!-- An on/off switch with its name beside it: "English", "Listen first". -->
<script lang="ts">
	let { checked = $bindable(), label, onchange }: { checked: boolean; label: string; onchange?: () => void } = $props();
</script>

<label>
	<input type="checkbox" bind:checked {onchange} />
	<span class="knob" aria-hidden="true"></span>
	{label}
</label>

<style>
	label {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		min-height: 1.75rem;
		font-size: var(--text-sm);
		color: var(--ink-2);
		cursor: pointer;
	}

	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.knob {
		position: relative;
		width: 30px;
		height: 18px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface-2);
		transition: background var(--duration);
	}

	.knob::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--muted);
		transition: left var(--duration);
	}

	input:checked + .knob {
		border-color: var(--accent);
		background: var(--accent);
	}

	input:checked + .knob::after {
		left: 14px;
		background: var(--bg);
	}

	input:focus-visible + .knob {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
