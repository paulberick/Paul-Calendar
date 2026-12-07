// Run: node tests/wooReading.test.mjs
import {
    getTarotBlock,
    hashString,
    pickTarot,
    getChineseYear,
    lunarNewYearDate,
    lahiriAyanamsa,
    nakshatraIndex,
    getNakshatra,
    getSunSign,
    buildWooReading,
    TAROT_COUNT
} from "../engine/wooReading.js";

let failures = 0;

function eq(label, got, want) {
    const ok = Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want);
    if (!ok) failures++;
    console.log(`${ok ? "ok  " : "FAIL"} ${label}:\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`);
}

function ok(label, cond) {
    if (!cond) failures++;
    console.log(`${cond ? "ok  " : "FAIL"} ${label}`);
}

// America/New_York local constructors (box is ET; be explicit anyway)
function ny(y, m, d, h = 0, min = 0) {
    return new Date(y, m - 1, d, h, min, 0, 0);
}

eq("78 tarot cards", TAROT_COUNT, 78);

eq("LNY 2026 is Feb 17", lunarNewYearDate(2026), { year: 2026, month: 2, day: 17 });
eq("LNY 2027 is Feb 6", lunarNewYearDate(2027), { year: 2027, month: 2, day: 6 });

eq("before LNY 2026 is Wood Snake", getChineseYear(ny(2026, 2, 16, 12)).name, "Wood Snake");
eq("LNY 2026 morning is Fire Horse", getChineseYear(ny(2026, 2, 17, 0)).name, "Fire Horse");
eq("Dec 7 2026 is Fire Horse", getChineseYear(ny(2026, 12, 7, 9)).name, "Fire Horse");
eq("day before LNY 2027 still Fire Horse", getChineseYear(ny(2027, 2, 5, 12)).name, "Fire Horse");
eq("LNY 2027 is Fire Goat", getChineseYear(ny(2027, 2, 6, 0)).name, "Fire Goat");

eq("nakshatra 0 deg -> Ashwini", nakshatraIndex(0), 0);
eq("nakshatra just into Bharani", nakshatraIndex(360 / 27 + 1e-9), 1);
eq("nakshatra 359.9 -> Revati", nakshatraIndex(359.9), 26);
eq("nakshatra wraps negative", nakshatraIndex(-0.01), 26);
eq("nakshatra last degree of Ashwini", nakshatraIndex(360 / 27 - 1e-9), 0);

const mid2026 = ny(2026, 7, 1, 12);
const aya = lahiriAyanamsa(mid2026);
ok("Lahiri ayanamsa ~24.2 in mid-2026", aya > 24.1 && aya < 24.3);

const naks = getNakshatra(mid2026);
ok("sidereal = tropical - ayanamsa (mod 360)",
    Math.abs(((naks.tropical - naks.ayanamsa) % 360 + 360) % 360 - naks.sidereal) < 1e-9);
ok("nakshatra index matches sidereal lon", naks.index === nakshatraIndex(naks.sidereal));
ok("nakshatra name present", typeof naks.name === "string" && naks.name.length > 2);

// Blocks: 00:00, 08:00, 16:00 America/New_York
eq("00:00 is block 0", getTarotBlock(ny(2026, 12, 7, 0, 0)).blockIndex, 0);
eq("07:59 is block 0", getTarotBlock(ny(2026, 12, 7, 7, 59)).blockIndex, 0);
eq("08:00 is block 1", getTarotBlock(ny(2026, 12, 7, 8, 0)).blockIndex, 1);
eq("15:59 is block 1", getTarotBlock(ny(2026, 12, 7, 15, 59)).blockIndex, 1);
eq("16:00 is block 2", getTarotBlock(ny(2026, 12, 7, 16, 0)).blockIndex, 2);
eq("23:59 is block 2", getTarotBlock(ny(2026, 12, 7, 23, 59)).blockIndex, 2);

const a = pickTarot(ny(2026, 12, 7, 9, 22));
const b = pickTarot(ny(2026, 12, 7, 9, 45));
const c = pickTarot(ny(2026, 12, 7, 15, 59));
eq("same block -> same tarot index", a.index, b.index);
eq("same block later hour still same card", a.index, c.index);
eq("same block -> same card name", a.name, c.name);

const nearby = [];
for (let d = 1; d <= 20; d++) {
    nearby.push(pickTarot(ny(2026, 12, d, 7, 59)).index);
    nearby.push(pickTarot(ny(2026, 12, d, 9, 0)).index);
    nearby.push(pickTarot(ny(2026, 12, d, 16, 0)).index);
}
ok("adjacent 8-hour blocks usually draw different cards", new Set(nearby).size >= 20);

const keys = new Set();
const indexes = new Set();
for (let d = 1; d <= 30; d++) {
    const p = pickTarot(ny(2026, 12, d, 9, 0));
    keys.add(getTarotBlock(ny(2026, 12, d, 9, 0)).blockKey);
    indexes.add(p.index);
}
ok("30 mornings produce 30 distinct block keys", keys.size === 30);
ok("tarot varies across days (not a constant draw)", indexes.size >= 15);

eq("hash is stable", hashString("2026-12-07|1"), hashString("2026-12-07|1"));
ok("different seeds hash differently", hashString("2026-12-07|0") !== hashString("2026-12-07|1"));

const r1 = buildWooReading(ny(2026, 12, 7, 9, 22));
const r2 = buildWooReading(ny(2026, 12, 7, 11, 0));
eq("full reading deterministic in a block", r1.plainText, r2.plainText);
eq("Dec 7 2026 morning is Sagittarius-ish season", r1.sun.name, "Sagittarius");
ok("reading has all four systems",
    r1.segments.some(s => s.kind === "tarot") &&
    r1.segments.some(s => s.kind === "western") &&
    r1.segments.some(s => s.kind === "chinese") &&
    r1.segments.some(s => s.kind === "vedic"));
ok("reading is short", r1.plainText.length > 80 && r1.plainText.length < 700);
ok("sun sign helper works", getSunSign(ny(2026, 12, 7, 9)).name === "Sagittarius");

console.log("\n--- sample Dec 7 2026 9:22 AM ET ---");
console.log("tarot:", r1.tarot.name, "—", r1.tarot.meaning);
console.log("western:", r1.segments.filter(s => s.kind === "western").map(s => s.text).join(""));
console.log("chinese:", r1.chinese.name, "—", r1.chinese.note);
console.log("vedic:", r1.vedic.name, "—", r1.vedic.note);
console.log("plain:\n", r1.plainText);

if (failures) {
    console.error(`\n${failures} failure(s)`);
    process.exit(1);
}
console.log("\nall tests passed");
