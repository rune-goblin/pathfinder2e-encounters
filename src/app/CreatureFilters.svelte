<script lang="ts">
  import Button from '@motion-proto/live-tokens/components/Button.svelte';
  import Input from '@motion-proto/live-tokens/components/Input.svelte';
  import CollapsibleSection from '@motion-proto/live-tokens/components/CollapsibleSection.svelte';
  import Toggle from '@motion-proto/live-tokens/components/Toggle.svelte';
  import SelectBadge from '../components/SelectBadge.svelte';
  import { filterOptions, type Metadata } from './encounter';
  import { addTrait, removeTrait, type TraitTerm } from './trait-filter';

  interface Props {
    metadata: Metadata;
    size: string[];
    family: string[];
    trait: TraitTerm[];
    creatureType: string[];
    rarity: string[];
    remasterOnly: boolean;
  }

  let {
    metadata,
    size = $bindable(),
    family = $bindable(),
    trait = $bindable(),
    creatureType = $bindable(),
    rarity = $bindable(),
    remasterOnly = $bindable(),
  }: Props = $props();

  let sizeExpanded = $state(true);
  let familyExpanded = $state(false);
  let traitExpanded = $state(false);
  let creatureTypeExpanded = $state(false);
  let rarityExpanded = $state(false);

  let traitSearch = $state('');
  let familySearch = $state('');

  const traitValues = $derived(trait.map((t) => t.value));
  const visibleTraits = $derived(filterOptions(metadata.traits, traitValues, traitSearch));
  const visibleFamilies = $derived(filterOptions(metadata.families, family, familySearch));

  function toggle(arr: string[], value: string): string[] {
    return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
  }
</script>

<div class="refine">
  <div class="filters-header">
    <h2 class="section-title">Filter Creatures</h2>
    <div class="legacy-toggle">
      <button
        type="button"
        class="legacy-toggle-label"
        onclick={() => (remasterOnly = !remasterOnly)}
      >Remaster only</button>
      <Toggle
        ariaLabel="Remaster only"
        checked={remasterOnly}
        onchange={(v) => (remasterOnly = v)}
      />
    </div>
  </div>
  <CollapsibleSection
    variant="container"
    label="Size"
    open={sizeExpanded}
    ontoggle={() => (sizeExpanded = !sizeExpanded)}
  >
    {#snippet summary()}
      {#if size.length}
        <div class="reset-wrap">
          <Button variant="outline" size="small" onclick={(e) => { e.stopPropagation(); size = []; }}>Reset</Button>
        </div>
      {/if}
    {/snippet}
    <div class="badges">
      {#each metadata.sizes as opt}
        <SelectBadge selected={size.includes(opt)} label={opt} onclick={() => (size = toggle(size, opt))} />
      {/each}
    </div>
  </CollapsibleSection>

  <CollapsibleSection
    variant="container"
    label="Family"
    open={familyExpanded}
    ontoggle={() => (familyExpanded = !familyExpanded)}
  >
    {#snippet summary()}
      {#if family.length}
        <div class="reset-wrap">
          <Button variant="outline" size="small" onclick={(e) => { e.stopPropagation(); family = []; }}>Reset</Button>
        </div>
      {/if}
    {/snippet}
    <Input
      type="search"
      placeholder="Filter families…"
      bind:value={familySearch}
    />
    <div class="badges scroll">
      {#each visibleFamilies as opt (opt)}
        <SelectBadge selected={family.includes(opt)} label={opt} onclick={() => (family = toggle(family, opt))} />
      {/each}
    </div>
  </CollapsibleSection>

  <CollapsibleSection
    variant="container"
    label="Trait"
    open={traitExpanded}
    ontoggle={() => (traitExpanded = !traitExpanded)}
  >
    {#snippet summary()}
      {#if trait.length}
        <div class="reset-wrap">
          <Button variant="outline" size="small" onclick={(e) => { e.stopPropagation(); trait = []; }}>Reset</Button>
        </div>
      {/if}
    {/snippet}
    <Input
      type="search"
      placeholder="Filter traits…"
      bind:value={traitSearch}
    />
    <div class="badges scroll">
      {#each visibleTraits as opt (opt)}
        <SelectBadge
          selected={traitValues.includes(opt)}
          label={opt}
          onclick={() => (trait = traitValues.includes(opt) ? removeTrait(trait, opt) : addTrait(trait, opt))}
        />
      {/each}
    </div>
  </CollapsibleSection>

  <CollapsibleSection
    variant="container"
    label="Creature type"
    open={creatureTypeExpanded}
    ontoggle={() => (creatureTypeExpanded = !creatureTypeExpanded)}
  >
    {#snippet summary()}
      {#if creatureType.length}
        <div class="reset-wrap">
          <Button variant="outline" size="small" onclick={(e) => { e.stopPropagation(); creatureType = []; }}>Reset</Button>
        </div>
      {/if}
    {/snippet}
    <div class="badges">
      {#each metadata.creature_types as opt}
        <SelectBadge selected={creatureType.includes(opt)} label={opt} onclick={() => (creatureType = toggle(creatureType, opt))} />
      {/each}
    </div>
  </CollapsibleSection>

  <CollapsibleSection
    variant="container"
    label="Rarity"
    open={rarityExpanded}
    ontoggle={() => (rarityExpanded = !rarityExpanded)}
  >
    {#snippet summary()}
      {#if rarity.length}
        <div class="reset-wrap">
          <Button variant="outline" size="small" onclick={(e) => { e.stopPropagation(); rarity = []; }}>Reset</Button>
        </div>
      {/if}
    {/snippet}
    <div class="badges">
      {#each metadata.rarities as opt}
        <SelectBadge selected={rarity.includes(opt)} label={opt} onclick={() => (rarity = toggle(rarity, opt))} />
      {/each}
    </div>
  </CollapsibleSection>
</div>

<style>
  .refine {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .filters-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-12, 12px);
    margin: 0 0 var(--space-8, 8px);
  }
  .legacy-toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--toggle-gap, var(--space-8, 8px));
  }
  .legacy-toggle-label {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    color: var(--toggle-label);
    font-family: var(--toggle-label-font-family, var(--font-sans));
    font-size: var(--toggle-label-font-size, var(--font-size-sm));
    font-weight: var(--toggle-label-font-weight, var(--font-weight-normal));
  }
  .section-title {
    font-family: var(--body-xl-font-family);
    font-size: var(--body-xl-font-size);
    font-weight: var(--font-weight-bold);
    line-height: var(--body-xl-line-height);
    text-transform: none;
    letter-spacing: var(--body-xl-letter-spacing);
    margin: 0;
    color: var(--text-primary);
  }
  .reset-wrap { margin-left: auto; }
  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-6, 6px);
  }
  .badges.scroll {
    max-height: 220px;
    overflow-y: auto;
    padding: var(--space-4, 4px) 2px;
  }
</style>
