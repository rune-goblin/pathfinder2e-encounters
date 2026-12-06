import { describe, expect, it } from 'vitest';
import {
  addTrait,
  matchesTraits,
  normalizeTraits,
  removeTrait,
  setTraitOr,
  toggleTraitExclude,
  traitGroups,
  type TraitTerm,
} from './trait-filter';

// '|' marks a trait joined with "or" to the one before; '!' marks an excluded trait.
const terms = (spec: string): TraitTerm[] =>
  spec.split(' ').map((tok) => {
    const or = tok.startsWith('|');
    const exclude = tok.replace('|', '').startsWith('!');
    const value = tok.replace(/^[|!]+/, '');
    return { value, ...(exclude ? { exclude } : {}), ...(or ? { or } : {}) };
  });

const groups = (t: TraitTerm[]) =>
  traitGroups(t).map((g) => g.map((x) => (x.exclude ? '!' : '') + x.value));

describe('traitGroups', () => {
  it('ands separate traits', () => {
    expect(groups(terms('a b'))).toEqual([['a'], ['b']]);
  });

  it('joins an or-flagged trait into the group before it', () => {
    expect(groups(terms('cantrip fire |cold'))).toEqual([['cantrip'], ['fire', 'cold']]);
  });

  it('joins excluded traits like any other', () => {
    expect(groups(terms('a |!b !c'))).toEqual([['a', '!b'], ['!c']]);
  });

  it('ignores or on the first trait', () => {
    expect(groups(terms('|a b'))).toEqual([['a'], ['b']]);
  });
});

describe('matchesTraits', () => {
  const q = terms('undead fire |cold !mindless');

  it('requires one trait from every group', () => {
    expect(matchesTraits(['undead', 'cold'], q)).toBe(true);
    expect(matchesTraits(['undead', 'fire'], q)).toBe(true);
    expect(matchesTraits(['undead'], q)).toBe(false);
    expect(matchesTraits(['fire', 'cold'], q)).toBe(false);
  });

  it('rejects creatures with an excluded trait', () => {
    expect(matchesTraits(['undead', 'cold', 'mindless'], q)).toBe(false);
  });

  it('accepts either side of an or between an included and an excluded trait', () => {
    const feyOrNotEarth = terms('fey |!earth');
    expect(matchesTraits(['fey', 'earth'], feyOrNotEarth)).toBe(true);
    expect(matchesTraits(['beast'], feyOrNotEarth)).toBe(true);
    expect(matchesTraits(['earth'], feyOrNotEarth)).toBe(false);
  });

  it('matches everything when no traits are selected', () => {
    expect(matchesTraits([], [])).toBe(true);
  });
});

describe('removeTrait', () => {
  it('keeps the rest of an or group apart from the chip before it when its first trait goes', () => {
    expect(groups(removeTrait(terms('a b |c |d'), 'b'))).toEqual([['a'], ['c', 'd']]);
  });

  it('keeps the group together when a middle trait goes', () => {
    expect(groups(removeTrait(terms('a |b |c'), 'b'))).toEqual([['a', 'c']]);
  });

  it('keeps the group together when its last trait goes', () => {
    expect(groups(removeTrait(terms('a |b c'), 'b'))).toEqual([['a'], ['c']]);
  });

  it('clears the new first trait’s or flag when the first trait goes', () => {
    expect(removeTrait(terms('a |b c'), 'a')).toEqual(terms('b c'));
  });

  it('leaves the terms alone for an unknown trait', () => {
    expect(removeTrait(terms('a |b'), 'z')).toEqual(terms('a |b'));
  });
});

describe('toggleTraitExclude', () => {
  it('keeps the trait in its group', () => {
    expect(groups(toggleTraitExclude(terms('a |b |c'), 'b'))).toEqual([['a', '!b', 'c']]);
  });

  it('includes an excluded trait again', () => {
    expect(toggleTraitExclude(terms('a !b'), 'b')).toEqual(terms('a b'));
  });
});

describe('setTraitOr and addTrait', () => {
  it('sets and clears the or flag', () => {
    const joined = setTraitOr(terms('a b'), 'b', true);
    expect(groups(joined)).toEqual([['a', 'b']]);
    expect(groups(setTraitOr(joined, 'b', false))).toEqual([['a'], ['b']]);
  });

  it('joins a trait to an excluded one before it', () => {
    expect(groups(setTraitOr(terms('!a b'), 'b', true))).toEqual([['!a', 'b']]);
  });

  it('appends a new trait with and, once', () => {
    expect(addTrait(terms('a'), 'b')).toEqual(terms('a b'));
    expect(addTrait(terms('a'), 'a')).toEqual(terms('a'));
  });
});

describe('normalizeTraits', () => {
  it('keeps or flags after the first trait', () => {
    expect(normalizeTraits(terms('a |b'))).toEqual(terms('a |b'));
  });
});
