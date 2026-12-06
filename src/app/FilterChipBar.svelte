<script lang="ts">
  import Button from '@motion-proto/live-tokens/components/Button.svelte';
  import {
    removeTrait,
    setTraitOr,
    toggleTraitExclude,
    type TraitTerm,
  } from './trait-filter';

  interface Props {
    size: string[];
    family: string[];
    trait: TraitTerm[];
    creatureType: string[];
    rarity: string[];
    remasterOnly: boolean;
  }

  let {
    size = $bindable(),
    family = $bindable(),
    trait = $bindable(),
    creatureType = $bindable(),
    rarity = $bindable(),
    remasterOnly = $bindable(),
  }: Props = $props();

  type ValueKey = 'size' | 'family' | 'creatureType' | 'rarity';
  type Section =
    | { kind: 'values'; key: ValueKey; label: string; values: string[] }
    | { kind: 'traits' }
    | { kind: 'remaster' };

  const sections = $derived.by(() => {
    const out: Section[] = [];
    const values = (key: ValueKey, label: string, vals: string[]) => {
      if (vals.length) out.push({ kind: 'values', key, label, values: vals });
    };
    values('size', 'Size', size);
    values('family', 'Family', family);
    if (trait.length) out.push({ kind: 'traits' });
    values('creatureType', 'Creature type', creatureType);
    values('rarity', 'Rarity', rarity);
    if (remasterOnly) out.push({ kind: 'remaster' });
    return out;
  });

  function removeValue(key: ValueKey, value: string) {
    const without = (arr: string[]) => arr.filter((v) => v !== value);
    if (key === 'size') size = without(size);
    else if (key === 'family') family = without(family);
    else if (key === 'creatureType') creatureType = without(creatureType);
    else rarity = without(rarity);
  }

  function clearAll() {
    size = [];
    family = [];
    trait = [];
    creatureType = [];
    rarity = [];
    remasterOnly = false;
  }
</script>

{#if sections.length}
  <div class="chip-bar" aria-label="Active filters">
    {#each sections as section, si (section.kind === 'values' ? section.key : section.kind)}
      {#if si > 0}<span class="joiner">and</span>{/if}
      {#if section.kind === 'values'}
        <span class="label">{section.label}:</span>
        {#each section.values as value, vi (value)}
          {#if vi > 0}<span class="joiner">or</span>{/if}
          <span class="chip">
            <span class="chip-text">{value}</span>
            <button
              type="button"
              class="chip-remove"
              aria-label="Remove {section.label} {value}"
              onclick={() => removeValue(section.key, value)}
            >×</button>
          </span>
        {/each}
      {:else if section.kind === 'traits'}
        <span class="label">Trait:</span>
        {#each trait as term, ti (term.value)}
          {#if ti > 0}
            <span class="joiner-menu">
              <select
                aria-label="Combine {term.value} with the trait before it"
                value={term.or ? 'or' : 'and'}
                onchange={(e) => (trait = setTraitOr(trait, term.value, e.currentTarget.value === 'or'))}
              >
                <option value="and">and</option>
                <option value="or">or</option>
              </select>
            </span>
          {/if}
          <span class={['chip', { excluded: term.exclude }]}>
            <button
              type="button"
              class="chip-text chip-toggle"
              title={term.exclude ? 'Click to include' : 'Click to exclude'}
              aria-pressed={!!term.exclude}
              onclick={() => (trait = toggleTraitExclude(trait, term.value))}
            >{#if term.exclude}<span class="not">not</span>{' '}{/if}{term.value}</button>
            <button
              type="button"
              class="chip-remove"
              aria-label="Remove trait {term.value}"
              onclick={() => (trait = removeTrait(trait, term.value))}
            >×</button>
          </span>
        {/each}
      {:else}
        <span class="chip">
          <span class="chip-text">Remaster only</span>
          <button
            type="button"
            class="chip-remove"
            aria-label="Remove Remaster only"
            onclick={() => (remasterOnly = false)}
          >×</button>
        </span>
      {/if}
    {/each}
    <span class="clear">
      <Button variant="outline" size="small" onclick={clearAll}>Clear filters</Button>
    </span>
  </div>
{/if}

<style>
  .chip-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-6);
    margin-bottom: var(--space-8);
    font-family: var(--body-sm-font-family);
    font-size: var(--body-sm-font-size);
    font-weight: var(--body-sm-font-weight);
    line-height: var(--body-sm-line-height);
    letter-spacing: var(--body-sm-letter-spacing);
  }
  .label {
    color: var(--text-primary);
    font-weight: var(--font-weight-bold);
  }
  .joiner {
    color: var(--text-tertiary);
    font-style: italic;
  }
  .chip {
    display: inline-flex;
    align-items: stretch;
    border: var(--border-width-1) solid var(--border-neutral-medium);
    border-radius: var(--radius-md);
    background: var(--surface-neutral-lower);
    color: var(--text-primary);
    overflow: hidden;
  }
  .chip.excluded {
    border-color: var(--border-danger-medium);
    background: var(--surface-danger-lowest);
  }
  .chip-text {
    padding: var(--space-2) var(--space-6);
  }
  .chip-toggle {
    background: none;
    border: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .chip-toggle:hover,
  .chip-remove:hover {
    background: var(--surface-neutral-low);
  }
  .not {
    color: var(--text-danger);
    font-weight: var(--font-weight-bold);
  }
  .chip-remove {
    background: none;
    border: 0;
    border-left: var(--border-width-1) solid var(--border-neutral-medium);
    color: var(--text-secondary);
    font: inherit;
    padding: 0 var(--space-6);
    cursor: pointer;
  }
  .joiner-menu {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .joiner-menu select {
    appearance: none;
    background: none;
    border: var(--border-width-1) solid transparent;
    border-radius: var(--radius-md);
    color: var(--text-secondary);
    font: inherit;
    font-style: italic;
    padding: var(--space-2) var(--space-16) var(--space-2) var(--space-4);
    cursor: pointer;
  }
  .joiner-menu select:hover,
  .joiner-menu select:focus-visible {
    border-color: var(--border-neutral-medium);
  }
  .joiner-menu::after {
    content: '▾';
    position: absolute;
    right: var(--space-4);
    color: var(--text-secondary);
    pointer-events: none;
  }
  .clear { margin-left: auto; }
</style>
