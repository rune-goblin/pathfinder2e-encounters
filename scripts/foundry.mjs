// Supplements the AoN creature list with NPC actors from the Foundry VTT pf2e
// system's compendium packs, which also stat every in-adventure and PFS NPC.
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO_URL = "https://github.com/foundryvtt/pf2e.git";
const PACKS_PATH = "packs/pf2e";
export const ID_PREFIX = "f:";

const SIZES = { tiny: "Tiny", sm: "Small", med: "Medium", lg: "Large", huge: "Huge", grg: "Gargantuan" };
const SKIPPED_VARIANT = /\([^)]*\b(?:BB|Spellcaster)\b[^)]*\)/i;
// Pre-remaster actors still carry alignment traits; the AoN data has none.
const ALIGNMENT_TRAITS = new Set(["chaotic", "evil", "good", "lawful"]);
const ELITE_WEAK = /^(?:elite|weak)\s+/i;

// Word-set key: AoN writes "Adult Blue Dragon" where Foundry writes "Blue Dragon (Adult)".
const nameKey = (s) =>
  (s.toLowerCase().replace(/['’]/g, "").match(/[a-z0-9]+/g) ?? []).sort().join(" ");
const baseName = (s) => s.replace(/\s*\([^)]*\)/g, "");
const titleKey = (s) =>
  s.toLowerCase().replace(/\b(pathfinder|lost omens)\b/g, "").replace(/[^a-z0-9]/g, "");

async function cloneRepo() {
  const dir = await mkdtemp(join(tmpdir(), "pf2e-foundry-"));
  const git = (...args) => execFileSync("git", args, { stdio: ["ignore", "ignore", "inherit"] });
  git("clone", "--quiet", "--depth", "1", "--filter=blob:none", "--sparse", REPO_URL, dir);
  git("-C", dir, "sparse-checkout", "set", PACKS_PATH);
  return dir;
}

async function* walkJson(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkJson(path);
    else if (entry.name.endsWith(".json") && !entry.name.startsWith("_")) yield path;
  }
}

async function readActors(packsDir) {
  const actors = [];
  for await (const path of walkJson(packsDir)) {
    const doc = JSON.parse(await readFile(path, "utf8"));
    if (doc?.type === "npc") actors.push(doc);
  }
  return actors;
}

function traitSpeller(aonCreatures) {
  const spelling = new Map();
  for (const c of aonCreatures) for (const t of c.traits) spelling.set(t.toLowerCase().replace(/-/g, " "), t);
  return (slug) => {
    const words = slug.replace(/-/g, " ");
    return spelling.get(words) ?? words.replace(/\b\w/g, (ch) => ch.toUpperCase());
  };
}

function mapActor(actor, spellTrait) {
  const { details, traits } = actor.system;
  return {
    id: ID_PREFIX + actor._id,
    name: actor.name,
    creature_type: "Creature",
    level: details.level.value,
    alignment: "No Alignment",
    size: SIZES[traits.size?.value] ?? "",
    rarity: traits.rarity ?? "common",
    family: "",
    npc: false,
    traits: (traits.value ?? [])
      .filter((t) => !ALIGNMENT_TRAITS.has(t))
      .map(spellTrait)
      .sort((a, b) => a.localeCompare(b)),
    remaster: !!details.publication?.remaster,
  };
}

/**
 * Keeps Foundry actors AoN lacks. Drops Beginner Box copies, spellcaster
 * dragon variants, Elite/Weak copies of AoN creatures (the app applies those
 * adjustments itself), and cosmetic "(...)" variants at an AoN creature's level.
 * PFS tier variants at other levels stay, since each is a distinct stat block.
 */
function isNew(actor, aonNames, aonBaseLevels) {
  const { name } = actor;
  const level = actor.system.details.level.value;
  if (SKIPPED_VARIANT.test(name)) return false;
  if (aonNames.has(nameKey(name))) return false;
  if (ELITE_WEAK.test(name) && aonNames.has(nameKey(baseName(name.replace(ELITE_WEAK, ""))))) return false;
  return !aonBaseLevels.has(`${nameKey(baseName(name))}|${level}`);
}

/** Maps a Foundry publication title onto the AoN spelling of the same book, when AoN has it. */
function sourceSpeller(sourceYears) {
  const byKey = new Map([...sourceYears.keys()].map((t) => [titleKey(t), t]));
  return (title) => byKey.get(titleKey(title)) ?? title;
}

export async function fetchFoundryCreatures(aonCreatures, sourceYears) {
  const repo = await cloneRepo();
  try {
    const actors = await readActors(join(repo, PACKS_PATH));
    const aonNames = new Set(aonCreatures.map((c) => nameKey(c.name)));
    const aonBaseLevels = new Set(aonCreatures.map((c) => `${nameKey(c.name)}|${c.level}`));
    const spellTrait = traitSpeller(aonCreatures);
    const spellSource = sourceSpeller(sourceYears);

    const seen = new Set();
    const creatures = [];
    for (const actor of actors) {
      if (!isNew(actor, aonNames, aonBaseLevels)) continue;
      const key = `${nameKey(actor.name)}|${actor.system.details.level.value}`;
      if (seen.has(key) || seen.has(actor._id)) continue;
      seen.add(key).add(actor._id);
      creatures.push(mapActor(actor, spellTrait));

      const title = actor.system.details.publication?.title?.trim();
      if (title) {
        const spelled = spellSource(title);
        if (!sourceYears.has(spelled)) sourceYears.set(spelled, null);
      }
    }
    console.log(`Foundry: ${actors.length} NPC actors, ${creatures.length} added`);
    return creatures;
  } finally {
    await rm(repo, { recursive: true, force: true });
  }
}
