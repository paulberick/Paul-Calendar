// Run: node tests/solarYear.test.mjs   (any TZ; try TZ=America/New_York and TZ=Australia/Sydney)
import {
    WINDOW_DAYS, turningPoints, windowTurningPoints, dayPosition, dateFromOffset,
    pathFraction, positionFromFraction, offsetFromAxis, sunAngle, warmthPhase,
    seasonOfKind, turningPointName, turningPointEmoji, surroundingTurningPoints,
    moonDots, moonInfo, hemisphereFromTimeZone, hemisphereFromLatitude, chooseHemisphere
} from "../engine/solarYear.js";

let failures = 0;
function ok(label, cond, detail = "") {
    if (!cond) failures++;
    console.log(`${cond ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`);
}
const near = (a, b, eps) => Math.abs(a - b) <= eps;
const MIN = 60000;

/* ---------- season dates (UTC instants, from astronomy-engine) ---------- */

const today = new Date(2026, 11, 8, 15, 0);      // Dec 8 2026, local
const all = turningPoints(today);
ok("12 turning points across 3 years", all.length === 12);
ok("sorted chronologically", all.every((p, i) => !i || all[i - 1].date < p.date));

const find = (y, kind) => all.find(p => p.year === y && p.kind === kind).date.getTime();
ok("2026 March equinox 14:46 UTC", near(find(2026, 0), Date.UTC(2026, 2, 20, 14, 46), 2 * MIN));
ok("2026 June solstice 08:24 UTC", near(find(2026, 1), Date.UTC(2026, 5, 21, 8, 24), 2 * MIN));
ok("2026 September equinox 00:05 UTC", near(find(2026, 2), Date.UTC(2026, 8, 23, 0, 5), 2 * MIN));
ok("2026 December solstice 20:50 UTC", near(find(2026, 3), Date.UTC(2026, 11, 21, 20, 50), 2 * MIN));
ok("2027 March equinox 20:25 UTC", near(find(2027, 0), Date.UTC(2027, 2, 20, 20, 25), 2 * MIN));

/* ---------- window membership spans two calendar years ---------- */

const win = windowTurningPoints(today);
ok("window from Dec 8 2026 has June, Sept, Dec and March points",
    win.map(p => `${p.year}:${p.kind}`).join() === "2026:1,2026:2,2026:3,2027:0",
    win.map(p => `${p.year}:${p.kind}`).join(" "));
ok("window points all inside ±183 days", win.every(p => Math.abs(p.pos) <= WINDOW_DAYS));
ok("spans two calendar years", new Set(win.map(p => p.date.getUTCFullYear())).size === 2);

const jan = windowTurningPoints(new Date(2027, 0, 15, 9));
ok("mid-January 2027 window includes Dec 2026 and Jun 2027 points",
    jan.some(p => p.year === 2026 && p.kind === 3) && jan.some(p => p.year === 2027 && p.kind === 1));

// Never fewer than 3, never more than 5 points, whatever the day
let minCount = 9, maxCount = 0;
for (let i = 0; i < 366; i++) {
    const n = windowTurningPoints(new Date(2026, 0, 1 + i, 12)).length;
    minCount = Math.min(minCount, n); maxCount = Math.max(maxCount, n);
}
ok("3 to 5 turning points in any window", minCount >= 3 && maxCount <= 5, `${minCount}..${maxCount}`);

/* ---------- date <-> position mapping ---------- */

ok("today at noon is position 0", dayPosition(new Date(2026, 11, 8, 12), today) === 0);
ok("midnight is -0.5", dayPosition(new Date(2026, 11, 8, 0), today) === -0.5);
ok("tomorrow noon is +1", dayPosition(new Date(2026, 11, 9, 12), today) === 1);
ok("one year earlier crosses a leap-free span", dayPosition(new Date(2025, 11, 8, 12), today) === -365);
ok("across a DST change days stay whole",
    dayPosition(new Date(2027, 2, 20, 12), new Date(2027, 2, 1, 12)) === 19 &&
    dayPosition(new Date(2026, 10, 10, 12), new Date(2026, 9, 25, 12)) === 16);
ok("dateFromOffset round-trips", [-183, -31, -1, 0, 1, 45, 183].every(d =>
    dayPosition(dateFromOffset(today, d), today) === d));
ok("dateFromOffset lands on noon", dateFromOffset(today, 5).getHours() === 12);
ok("dateFromOffset +13 is Dec 21", (() => { const d = dateFromOffset(today, 13); return d.getMonth() === 11 && d.getDate() === 21; })());

ok("path fraction: start 0, today 0.5, end 1",
    pathFraction(-WINDOW_DAYS) === 0 && pathFraction(0) === 0.5 && pathFraction(WINDOW_DAYS) === 1);
ok("fraction round-trips", [-183, -7, 0, 90, 183].every(p => near(positionFromFraction(pathFraction(p)), p, 1e-9)));
ok("axis coordinate → day offset", offsetFromAxis(100, 100, 700) === -183 &&
    offsetFromAxis(400, 100, 700) === 0 && offsetFromAxis(700, 100, 700) === 183);
ok("axis coordinate clamps outside the helix", offsetFromAxis(-50, 100, 700) === -183 && offsetFromAxis(900, 100, 700) === 183);
ok("axis coordinate rounds to whole days", Number.isInteger(offsetFromAxis(333.3, 100, 700)));

/* ---------- helix angle ---------- */

const pts = turningPoints(today);
const solstice = pts.find(p => p.year === 2026 && p.kind === 3);
ok("sun angle is 3π/2 at the December solstice", near(sunAngle(solstice.pos, pts), 1.5 * Math.PI, 1e-9));
const june = pts.find(p => p.year === 2026 && p.kind === 1);
ok("warmth phase: June solstice is summer's peak (phase 0) in the north", near(warmthPhase(june.pos, pts, "north"), 0, 1e-9));
ok("warmth phase: December solstice is summer's peak in the south", near(Math.cos(warmthPhase(solstice.pos, pts, "south")), 1, 1e-9));
ok("warmth phase: December solstice is winter's depth in the north", near(Math.cos(warmthPhase(solstice.pos, pts, "north")), -1, 1e-9));
ok("hemispheres are exactly opposite everywhere",
    [-183, -100, 0, 77, 183].every(d =>
        near(Math.cos(warmthPhase(d, pts, "north")), -Math.cos(warmthPhase(d, pts, "south")), 1e-9)));
const eq = pts.find(p => p.year === 2026 && p.kind === 0);
ok("equinoxes sit mid-way (warmth 0)", near(Math.cos(warmthPhase(eq.pos, pts, "north")), 0, 1e-9));

const { previous, next } = surroundingTurningPoints(0, pts);
ok("Dec 8 2026 is between the September equinox and the December solstice",
    previous.kind === 2 && next.kind === 3 && previous.year === 2026);

/* ---------- names and emoji by hemisphere ---------- */

ok("north: Mar Spring Equinox 🌱", turningPointName(0, "north") === "Spring Equinox" && turningPointEmoji(0, "north") === "🌱");
ok("north: Jun Summer Solstice ☀️", turningPointName(1, "north") === "Summer Solstice" && turningPointEmoji(1, "north") === "☀️");
ok("north: Sep Autumn Equinox 🍂", turningPointName(2, "north") === "Autumn Equinox" && turningPointEmoji(2, "north") === "🍂");
ok("north: Dec Winter Solstice ❄️", turningPointName(3, "north") === "Winter Solstice" && turningPointEmoji(3, "north") === "❄️");
ok("south: Mar Autumn Equinox 🍂", turningPointName(0, "south") === "Autumn Equinox" && turningPointEmoji(0, "south") === "🍂");
ok("south: Jun Winter Solstice ❄️", turningPointName(1, "south") === "Winter Solstice" && turningPointEmoji(1, "south") === "❄️");
ok("south: Sep Spring Equinox 🌱", turningPointName(2, "south") === "Spring Equinox" && turningPointEmoji(2, "south") === "🌱");
ok("south: Dec Summer Solstice ☀️", turningPointName(3, "south") === "Summer Solstice" && turningPointEmoji(3, "south") === "☀️");
ok("season that begins at the Dec solstice: winter north, summer south",
    seasonOfKind(3, "north") === "Winter" && seasonOfKind(3, "south") === "Summer");

/* ---------- hemisphere detection ---------- */

const south = ["Australia/Sydney", "Australia/Perth", "Pacific/Auckland", "America/Santiago",
    "America/Argentina/Buenos_Aires", "America/Argentina/Cordoba", "America/Sao_Paulo",
    "Africa/Johannesburg", "Indian/Mauritius", "Asia/Jakarta", "Antarctica/McMurdo", "America/Lima"];
const north = ["America/New_York", "America/Chicago", "Europe/London", "Asia/Tokyo", "Asia/Kolkata",
    "Africa/Cairo", "Africa/Lagos", "America/Mexico_City", "America/Bogota", "Pacific/Honolulu",
    "Asia/Singapore", "Europe/Moscow", "America/Caracas"];
ok("southern zones map to south", south.every(z => hemisphereFromTimeZone(z) === "south"),
    south.filter(z => hemisphereFromTimeZone(z) !== "south").join());
ok("northern zones map to north", north.every(z => hemisphereFromTimeZone(z) === "north"),
    north.filter(z => hemisphereFromTimeZone(z) !== "north").join());
ok("no zone → null", hemisphereFromTimeZone("") === null && hemisphereFromTimeZone(undefined) === null);
ok("latitude: -33.9 south, 39.96 north, 0 north, junk null",
    hemisphereFromLatitude(-33.9) === "south" && hemisphereFromLatitude(39.96) === "north" &&
    hemisphereFromLatitude(0) === "north" && hemisphereFromLatitude(NaN) === null &&
    hemisphereFromLatitude(null) === null);

const pick = a => JSON.stringify(chooseHemisphere(a));
ok("override beats everything", pick({ override: "south", latitude: 40, timeZone: "America/New_York" }) ===
    '{"hemisphere":"south","source":"manual"}');
ok("latitude beats time zone", pick({ latitude: -34, timeZone: "America/New_York" }) ===
    '{"hemisphere":"south","source":"location"}');
ok("time zone used without latitude", pick({ timeZone: "Australia/Sydney" }) ===
    '{"hemisphere":"south","source":"timezone"}');
ok("defaults to north", pick({}) === '{"hemisphere":"north","source":"default"}' && pick({ override: "bogus" }) ===
    '{"hemisphere":"north","source":"default"}');

/* ---------- moon ---------- */

const moons = moonDots(today);
ok("about 12–13 new and 12–13 full moons in the window",
    ["new", "full"].every(t => { const n = moons.filter(m => m.type === t).length; return n >= 12 && n <= 14; }),
    `${moons.filter(m => m.type === "new").length}/${moons.filter(m => m.type === "full").length}`);
ok("moon dots sorted and inside the window", moons.every((m, i) => (!i || moons[i - 1].pos <= m.pos) && Math.abs(m.pos) <= WINDOW_DAYS));
const mi = moonInfo(new Date(Date.UTC(2026, 11, 24, 1, 28)));
ok("moonInfo near the Dec 24 2026 full moon", mi.emoji === "🌕" && mi.lit > 0.97, `${mi.name} ${mi.lit.toFixed(2)}`);

if (failures) { console.error(`\n${failures} failure(s)`); process.exit(1); }
console.log("\nall solar year checks passed");
