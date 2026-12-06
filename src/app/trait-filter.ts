/** A selected trait. `or` joins it into the group of the trait before it. */
export type TraitTerm = { value: string; exclude?: boolean; or?: boolean };

/** Clears an `or` flag on the first trait, the one place it cannot join a group. */
export function normalizeTraits(terms: TraitTerm[]): TraitTerm[] {
  return terms.map((t, i) => {
    if (i > 0 || !t.or) return t;
    const { or: _, ...rest } = t;
    return rest;
  });
}

/** Splits the terms into groups: a creature must satisfy one term from every group. */
export function traitGroups(terms: TraitTerm[]): TraitTerm[][] {
  const groups: TraitTerm[][] = [];
  normalizeTraits(terms).forEach((t) => {
    if (t.or) groups[groups.length - 1].push(t);
    else groups.push([t]);
  });
  return groups;
}

export function matchesTraits(creatureTraits: string[], terms: TraitTerm[]): boolean {
  return traitGroups(terms).every((group) =>
    group.some((t) => creatureTraits.includes(t.value) !== !!t.exclude),
  );
}

export function addTrait(terms: TraitTerm[], value: string): TraitTerm[] {
  if (terms.some((t) => t.value === value)) return terms;
  return [...terms, { value }];
}

/**
 * Removes a trait without merging the groups on either side of it: the next
 * trait stays joined only when the removed trait was itself joined to the one before.
 */
export function removeTrait(terms: TraitTerm[], value: string): TraitTerm[] {
  const current = normalizeTraits(terms);
  const i = current.findIndex((t) => t.value === value);
  if (i < 0) return current;
  const rest = current.filter((_, j) => j !== i);
  const next = rest[i];
  if (next?.or && !current[i].or) {
    const { or: _, ...unjoined } = next;
    rest[i] = unjoined;
  }
  return normalizeTraits(rest);
}

export function toggleTraitExclude(terms: TraitTerm[], value: string): TraitTerm[] {
  return terms.map((t) => {
    if (t.value !== value) return t;
    if (!t.exclude) return { ...t, exclude: true };
    const { exclude: _, ...included } = t;
    return included;
  });
}

export function setTraitOr(terms: TraitTerm[], value: string, or: boolean): TraitTerm[] {
  return normalizeTraits(terms.map((t) => (t.value === value ? { ...t, or } : t)));
}
