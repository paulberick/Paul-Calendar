// Run: TZ=America/New_York node tests/wooDraw.test.mjs
import {
    randomInt, nextLocalMidnight, drawExpiry, createDraw, isDrawActive, deviceTimeZone
} from "../engine/wooDraw.js";
import { zonedTimeToUtc } from "../engine/birthTime.js";
import { tarotCard, TAROT_COUNT } from "../engine/wooReading.js";

let failures = 0;
function ok(label, cond, detail = "") {
    if (!cond) failures++;
    console.log(`${cond ? "ok  " : "FAIL"} ${label}${detail ? `  (${detail})` : ""}`);
}
const NY = "America/New_York";
const at = (y, m, d, h, mi = 0, tz = NY) => zonedTimeToUtc(y, m, d, h, mi, tz);
const fmt = (d, tz = NY) => d.toLocaleString("en-US", {
    timeZone: tz, month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit"
});
function expiry(label, drawn, want, tz = NY) {
    const got = fmt(drawExpiry(drawn, tz), tz);
    ok(`${label}: expires ${want}`, got === want, `got ${got}`);
}

ok("device zone is New York in this run", deviceTimeZone() === NY, deviceTimeZone());

// Paul's examples
expiry("draw 2:00 PM", at(2026, 12, 7, 14), "12/7, 10:00 PM");
expiry("draw 11:00 PM", at(2026, 12, 7, 23), "12/8, 12:00 AM");
expiry("draw 12:30 AM", at(2026, 12, 8, 0, 30), "12/8, 8:30 AM");
expiry("draw exactly at midnight", at(2026, 12, 8, 0), "12/8, 8:00 AM");
expiry("draw 4:00 PM (exactly 8h to midnight)", at(2026, 12, 7, 16), "12/8, 12:00 AM");
expiry("draw 3:59 PM", at(2026, 12, 7, 15, 59), "12/7, 11:59 PM");

// DST spring forward (Mar 8 2026, 2 AM → 3 AM): 8 real hours = 9 clock hours
expiry("DST spring: draw 1:00 AM", at(2026, 3, 8, 1), "3/8, 10:00 AM");
expiry("DST spring: draw 8:00 PM the night before", at(2026, 3, 7, 20), "3/8, 12:00 AM");
// DST fall back (Nov 1 2026, 2 AM → 1 AM): 8 real hours = 7 clock hours
expiry("DST fall: draw 12:30 AM", at(2026, 11, 1, 0, 30), "11/1, 7:30 AM");
expiry("DST fall: draw 8:00 PM the night before", at(2026, 10, 31, 20), "11/1, 12:00 AM");
// Device zone elsewhere: Sydney, and a zone with midnight DST shift (Chile)
expiry("Sydney: draw 9:00 PM", at(2026, 12, 7, 21, 0, "Australia/Sydney"), "12/8, 12:00 AM", "Australia/Sydney");
// Chile springs forward at 24:00 on Sep 5 2026: Sep 6 starts at 01:00.
const chile = at(2026, 9, 5, 20, 0, "America/Santiago");
const cm = nextLocalMidnight(chile, "America/Santiago");
ok("Santiago midnight exists after its midnight DST jump", cm > chile && cm - chile <= 5 * 3600e3 + 600e3,
    `${fmt(cm, "America/Santiago")} (${((cm - chile) / 3600e3).toFixed(2)}h later)`);

// Draw lifetime rules
const d1 = createDraw(at(2026, 12, 7, 14), { timeZone: NY });
ok("active just before expiry", isDrawActive(d1, new Date(d1.expiresAt - 1000)));
ok("expired at expiry instant", !isDrawActive(d1, new Date(d1.expiresAt)));
ok("no draw → not active", !isDrawActive(null, new Date()));
ok("old block-key string → not active", !isDrawActive("2026-12-07|1", new Date()));
ok("stored shape", ["cardIndex", "reversed", "drawnAt", "expiresAt"].every(k => k in d1));

// Randomness: crypto source, uniform cards, ~50/50 reversed
let calls = 0;
const counting = { getRandomValues(a) { calls++; return crypto.getRandomValues(a); } };
randomInt(78, counting);
ok("uses crypto.getRandomValues", calls >= 1);

const N = 7800;
const counts = new Array(78).fill(0);
let rev = 0;
for (let i = 0; i < N; i++) {
    const d = createDraw(new Date(), { timeZone: NY });
    counts[d.cardIndex]++;
    if (d.reversed) rev++;
}
const expected = N / 78;
const chi = counts.reduce((s, c) => s + (c - expected) ** 2 / expected, 0);
ok("all 78 cards appear", counts.every(c => c > 0), `min ${Math.min(...counts)}, max ${Math.max(...counts)}`);
ok("card distribution chi-square < 130 (df 77, p≈0.0001)", chi < 130, `chi² ${chi.toFixed(1)}`);
ok("reversed share ≈ 50%", Math.abs(rev / N - 0.5) < 0.025, `${(rev / N * 100).toFixed(2)}%`);

// Rejection sampling: force out-of-range values first
const seq = [0xffffffff, 5];
let k = 0;
ok("rejection sampling retries values ≥ limit",
    randomInt(78, { getRandomValues(a) { a[0] = seq[k++]; } }) === 5 && k === 2);

// Reversed meanings
let missing = [];
const seen = new Set();
for (let i = 0; i < TAROT_COUNT; i++) {
    const up = tarotCard(i, false), rv = tarotCard(i, true);
    if (!rv.meaning || rv.meaning === up.meaning || !rv.reversed) missing.push(up.name);
    seen.add(up.name);
}
ok("all 78 cards have a distinct reversed meaning", TAROT_COUNT === 78 && missing.length === 0 && seen.size === 78,
    missing.join(", "));

if (failures) { console.error(`\n${failures} failure(s)`); process.exit(1); }
console.log("\nall woo draw checks passed");
