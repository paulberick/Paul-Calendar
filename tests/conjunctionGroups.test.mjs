// Run: node tests/conjunctionGroups.test.mjs
import {
    extractBodies,
    formatGatheringTitle,
    consolidateConjunctions
} from "../engine/conjunctionGroups.js";

let failures = 0;

function eq(label, got, want) {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    if (!ok) failures++;
    console.log(`${ok ? "ok  " : "FAIL"} ${label}:\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`);
}

function ev(title, date, extra = {}) {
    return { icon: extra.icon ?? "🌙", title, date, type: "conjunction", ...extra };
}

eq("title triple alphabetical", formatGatheringTitle(["Moon", "Jupiter", "Mars"]), "Triple: Jupiter + Mars + Moon");
eq("title quad", formatGatheringTitle(["Venus", "Moon", "Mars", "Jupiter"]), "Quad: Jupiter + Mars + Moon + Venus");
eq("title moon pair", formatGatheringTitle(["Mars", "Moon"]), "Moon meets Mars");
eq("bodies from triple", extractBodies("Triple: Jupiter + Mars + Moon"), ["Moon", "Mars", "Jupiter"]);

const nov30 = consolidateConjunctions([
    ev("Moon meets Mars", "2026-11-30"),
    ev("Moon meets Jupiter", "2026-11-30"),
    ev("Triple: Jupiter + Mars + Moon", "2026-11-30", { icon: "✨" }),
    ev("Moon meets Venus", "2026-12-05"),
    { icon: "❄️", title: "Winter Solstice", date: "2026-12-21", type: "solstice" }
]);
eq("triple drops same-night pairs",
    nov30.map(e => `${e.date} ${e.title}`).sort(), [
    "2026-11-30 Triple: Jupiter + Mars + Moon",
    "2026-12-05 Moon meets Venus",
    "2026-12-21 Winter Solstice"
]);
eq("kept existing triple icon", nov30.find(e => /Triple/.test(e.title)).icon, "✨");

const merged = consolidateConjunctions([
    ev("Moon meets Mars", "2026-11-30"),
    ev("Moon meets Jupiter", "2026-11-30")
]);
eq("pairs that share a body become a triple card", merged.map(e => `${e.date} ${e.title}`), [
    "2026-11-30 Triple: Jupiter + Mars + Moon"
]);
eq("synthesized triple uses sparkle icon", merged[0].icon, "✨");

const separate = consolidateConjunctions([
    ev("Moon meets Mars", "2030-11-20"),
    ev("Venus meets Jupiter", "2030-11-20", { icon: "🪐" })
]);
eq("same-night pairs with no shared body stay two cards", separate.map(e => e.title).sort(), [
    "Moon meets Mars",
    "Venus meets Jupiter"
]);

const adjacent = consolidateConjunctions([
    ev("Moon meets Jupiter", "2026-12-27"),
    ev("Moon meets Mars", "2026-12-28"),
    ev("Triple: Jupiter + Mars + Moon", "2026-12-28", { icon: "✨" })
]);
eq("adjacent nights are not fused into one gathering", adjacent.map(e => `${e.date} ${e.title}`).sort(), [
    "2026-12-27 Moon meets Jupiter",
    "2026-12-28 Triple: Jupiter + Mars + Moon"
]);

const quadPairs = consolidateConjunctions([
    ev("Moon meets Mars", "2028-01-01"),
    ev("Moon meets Jupiter", "2028-01-01"),
    ev("Moon meets Venus", "2028-01-01")
]);
eq("three overlapping pairs become a quad", quadPairs.map(e => e.title), [
    "Quad: Jupiter + Mars + Moon + Venus"
]);

if (failures) {
    console.log(`\n${failures} failure(s)`);
    process.exit(1);
}
console.log("\nall conjunction grouping checks passed");
