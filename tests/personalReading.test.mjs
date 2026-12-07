// Run: node tests/personalReading.test.mjs
// Reference values: Skyfield + JPL DE421 (planets, ascendant) and
// lunar-python (BaZi), computed independently of astronomy-engine.
import { zonedTimeToUtc, tzOffsetMinutes } from "../engine/birthTime.js";
import {
    natalChart, ascendant, lahiriAyanamsa, vimshottari, taraBala,
    nakshatraIndex, findTransits, SIGNS
} from "../engine/natalChart.js";
import { getFourPillars, dayPillar, elementRelation } from "../engine/baZi.js";
import { buildPersonalReading, profileBirth } from "../engine/personalReading.js";
import { parseCities, searchCities } from "../ui/citySearch.js";

let failures = 0;
function ok(label, cond, detail = "") {
    if (!cond) failures++;
    console.log(`${cond ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`);
}
const near = (a, b, tol) => Math.abs(((a - b + 540) % 360) - 180) <= tol;
const iso = d => d.toISOString().replace(".000", "");

//---------------- time zones ----------------
ok("1985-06-15 14:30 New York (EDT) -> 18:30Z", iso(zonedTimeToUtc(1985, 6, 15, 14, 30, "America/New_York")) === "1985-06-15T18:30:00Z");
ok("1985-01-15 14:30 New York (EST) -> 19:30Z", iso(zonedTimeToUtc(1985, 1, 15, 14, 30, "America/New_York")) === "1985-01-15T19:30:00Z");
ok("Kolkata +05:30", iso(zonedTimeToUtc(1985, 6, 15, 14, 30, "Asia/Kolkata")) === "1985-06-15T09:00:00Z");
ok("London 1970 British Standard Time (+1 all year)", iso(zonedTimeToUtc(1970, 6, 1, 12, 0, "Europe/London")) === "1970-06-01T11:00:00Z");
ok("New York 1945 war time (-4)", iso(zonedTimeToUtc(1945, 1, 15, 12, 0, "America/New_York")) === "1945-01-15T16:00:00Z");
ok("Kathmandu 1960 (+05:30, before +05:45)", iso(zonedTimeToUtc(1960, 7, 1, 12, 0, "Asia/Kathmandu")) === "1960-07-01T06:30:00Z");
ok("DST gap 02:30 resolves forward to 03:30 EDT", iso(zonedTimeToUtc(2026, 3, 8, 2, 30, "America/New_York")) === "2026-03-08T07:30:00Z");
ok("DST overlap 01:30 takes the first (EDT)", iso(zonedTimeToUtc(2026, 11, 1, 1, 30, "America/New_York")) === "2026-11-01T05:30:00Z");
ok("offset Sydney Jan = +660", tzOffsetMinutes(Date.UTC(2020, 0, 15), "Australia/Sydney") === 660);

//---------------- natal chart ----------------
const birth = new Date("1985-06-15T18:30:00Z");
const chart = natalChart(birth, 39.961, -82.999, true);
const ref = { Sun: 84.579, Moon: 53.870, Mercury: 94.398, Venus: 38.865, Mars: 94.210, Jupiter: 316.776, Saturn: 232.692 };
for (const [b, v] of Object.entries(ref)) {
    ok(`natal ${b} ≈ ${v}° (±0.05)`, near(chart.positions[b], v, 0.05), chart.positions[b].toFixed(3));
}
ok("ascendant ≈ 186.78° Libra (±0.2)", near(chart.asc, 186.777, 0.2), chart.asc.toFixed(3));
ok("Sun Gemini, Moon Taurus, Asc Libra",
    SIGNS[chart.sunSign] === "Gemini" && SIGNS[chart.moonSign] === "Taurus" && SIGNS[chart.ascSign] === "Libra");
ok("Lahiri 1985.45 ≈ 23.65° (±0.02)", Math.abs(lahiriAyanamsa(birth) - 23.65) < 0.02, lahiriAyanamsa(birth).toFixed(3));
ok("Lahiri 2026 ≈ 24.22°", Math.abs(lahiriAyanamsa(new Date("2026-07-01T00:00:00Z")) - 24.218) < 0.02);
ok("sidereal Moon in Krittika (index 2), Vrishabha rashi", chart.moonNakshatra === 2 && chart.moonRashi === 1);
ok("lagna Kanya", chart.lagna === 5);
ok("southern-hemisphere ascendant is finite",
    Number.isFinite(ascendant(new Date("2000-01-01T00:00:00Z"), -33.87, 151.21)));
const noTime = natalChart(birth, 39.961, -82.999, false);
ok("unknown time: no ascendant or lagna", noTime.asc === null && noTime.lagna === null);
ok("unknown time: no moon house in transits", findTransits(noTime, new Date()).moonHouse === null);

//---------------- dasha ----------------
// Moon at 0° sidereal = start of Ashwini: Ketu 7y, then Venus 20y.
const b0 = new Date("2000-01-01T00:00:00Z");
const Y = 365.25 * 864e5;
let d = vimshottari(b0, 0, new Date(b0.getTime() + 0.3 * Y));
ok("Ashwini 0°: Ketu–Ketu at 0.3y", d.maha === "Ketu" && d.antar === "Ketu");
ok("Ketu–Ketu lasts 7*7/120 y = 0.408y", d.antar === "Ketu" && Math.abs((d.antarEnd - b0) / Y - 49 / 120) < 1e-9);
d = vimshottari(b0, 0, new Date(b0.getTime() + 0.45 * Y));
ok("then Ketu–Venus", d.maha === "Ketu" && d.antar === "Venus");
d = vimshottari(b0, 0, new Date(b0.getTime() + 8 * Y));
ok("at 8y: Venus–Venus", d.maha === "Venus" && d.antar === "Venus");
// Halfway through Bharani (Venus): balance 10y of Venus remains.
d = vimshottari(b0, 360 / 27 * 1.5, new Date(b0.getTime() + 9.9 * Y));
ok("mid-Bharani: Venus balance 10y", d.maha === "Venus" && Math.abs(d.birthBalanceYears - 10) < 1e-9);
d = vimshottari(b0, 360 / 27 * 1.5, new Date(b0.getTime() + 10.1 * Y));
ok("mid-Bharani: Sun maha after 10y", d.maha === "Sun" && d.antar === "Sun");
d = vimshottari(birth, chart.moonSidereal, new Date("2026-12-07T17:00:00Z"));
ok("test birth: Krittika → Sun first; Jupiter–Jupiter in Dec 2026", d.maha === "Jupiter" && d.antar === "Jupiter");

//---------------- tara bala ----------------
ok("same nakshatra = Janma", taraBala(2, 2).name === "Janma");
ok("next = Sampat", taraBala(2, 3).name === "Sampat");
ok("wraps: Revati → Ashwini from Revati = Sampat", taraBala(26, 0).name === "Sampat");
ok("10th = Janma again", taraBala(0, 9).name === "Janma" && taraBala(0, 9).count === 10);
ok("9th = Parama Mitra", taraBala(0, 8).name === "Parama Mitra");
ok("nakshatra index edges", nakshatraIndex(0) === 0 && nakshatraIndex(359.99) === 26);

//---------------- BaZi ----------------
const pillars = (isoUtc, y, m, dd, h) => {
    const p = getFourPillars(new Date(isoUtc), { year: y, month: m, day: dd, hour: h });
    return [p.year.hanzi, p.month.hanzi, p.day.hanzi, p.hour?.hanzi].join(" ");
};
ok("1985-06-15 14:30 Columbus = 乙丑 壬午 乙酉 癸未", pillars("1985-06-15T18:30:00Z", 1985, 6, 15, 14) === "乙丑 壬午 乙酉 癸未");
ok("2000-01-01 12:00 Beijing = 己卯 丙子 戊午 戊午", pillars("2000-01-01T04:00:00Z", 2000, 1, 1, 12) === "己卯 丙子 戊午 戊午");
ok("1990-02-03 23:30 Beijing (before Li Chun, late Zi) = 己巳 丁丑 己亥 丙子", pillars("1990-02-03T15:30:00Z", 1990, 2, 3, 23) === "己巳 丁丑 己亥 丙子");
ok("2026-12-07 12:00 Beijing = 丙午 庚子 乙卯 壬午", pillars("2026-12-07T04:00:00Z", 2026, 12, 7, 12) === "丙午 庚子 乙卯 壬午");
ok("day pillar 2000-01-01 = Wu Wu", dayPillar(2000, 1, 1).name === "Wu Wu");
ok("unknown time: no hour pillar",
    getFourPillars(new Date("1985-06-15T16:00:00Z"), { year: 1985, month: 6, day: 15, hour: 12 }, false).hour === null);
ok("five phases", elementRelation("Wood", "Wood") === "same" && elementRelation("Wood", "Fire") === "output" &&
    elementRelation("Wood", "Earth") === "wealth" && elementRelation("Wood", "Metal") === "power" &&
    elementRelation("Wood", "Water") === "resource");

//---------------- reading ----------------
const profile = { v: 1, date: "1985-06-15", time: "14:30", city: { name: "Columbus", lat: 39.961, lon: -82.999, tz: "America/New_York" } };
ok("profile birth → UTC", iso(profileBirth(profile).utc) === "1985-06-15T18:30:00Z");
const drawnAt = new Date("2026-12-07T09:00:00-05:00");
const draw = { index: 49, reversed: false };
const r1 = buildPersonalReading(drawnAt, profile, draw);
const r2 = buildPersonalReading(new Date(drawnAt.getTime()), profile, draw);
ok("same draw moment → identical personal reading", r1.plainText === r2.plainText);
ok("draw's card is used", r1.tarot.name === "King of Cups" && r1.tarot.reversed === false);
const rev = buildPersonalReading(drawnAt, profile, { index: 49, reversed: true });
ok("reversed draw uses reversed meaning", rev.tarot.reversed && rev.segments[0].text === "Feelings held in too tightly; let them settle.");
ok("reversed changes only the tarot phrase",
    rev.segments.filter(s => s.kind !== "tarot").map(s => s.text).join("") ===
    r1.segments.filter(s => s.kind !== "tarot").map(s => s.text).join(""));
ok("placements line is personal", r1.placements.includes("☉ Gemini") && r1.placements.includes("Asc Libra") && r1.placements.includes("Krittika") && r1.placements.includes("Yi Wood"), r1.placements);
ok("four systems present", ["tarot", "western", "chinese", "vedic"].every(k => r1.segments.some(s => s.kind === k)));
const other = buildPersonalReading(new Date("2026-12-07T09:00:00-05:00"),
    { v: 1, date: "1992-11-03", time: "06:10", city: { lat: 51.507, lon: -0.128, tz: "Europe/London" } });
ok("different person → different reading", other.plainText !== r1.plainText);
const unknown = buildPersonalReading(new Date("2026-12-07T09:00:00-05:00"), { ...profile, time: null });
ok("unknown time reading has no Asc", !unknown.placements.includes("Asc") && unknown.timeKnown === false);

//---------------- city search ----------------
const tsv = "#tz\tAmerica/New_York\tAmerica/Chicago\tEurope/Paris\n#cc\tUS=United States\tFR=France\n" +
    "Paris\t\tÎle-de-France\tFR\t48.853\t2.349\t2\n" +
    "Columbus\t\tOhio\tUS\t39.961\t-82.999\t0\n" +
    "Columbus\t\tGeorgia\tUS\t32.461\t-84.988\t0\n" +
    "Paris\t\tTexas\tUS\t33.661\t-95.556\t1\tTX\n" +
    "São Paulo\tSao Paulo\tSão Paulo\tBR\t-23.548\t-46.636\t1\n";
const rows = parseCities(tsv);
ok("search prefix keeps population order", searchCities(rows, "colum").map(c => c.admin).join() === "Ohio,Georgia");
ok("search with region", searchCities(rows, "paris, tx").length === 1 && searchCities(rows, "paris, tx")[0].tz === "America/Chicago");
ok("search folds accents", searchCities(rows, "sao pa").length === 1);

console.log(`\nsample: ${r1.placements}\n${r1.plainText}`);
if (failures) { console.error(`\n${failures} failure(s)`); process.exit(1); }
console.log("\nall personal reading checks passed");
