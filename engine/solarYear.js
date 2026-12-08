/**
 * ==========================================================
 * Solar Year Helix: math (no DOM)
 *
 * The helix shows a 366-day window centred on today
 * (183 days back, 183 days ahead). Everything here works on
 * a "day position": days since TODAY'S LOCAL NOON, as a
 * (possibly fractional) number. Local calendar fields are
 * used on purpose: parsing "YYYY-MM-DD" as UTC once shifted
 * the app's dates by a day.
 * ==========================================================
 */

import * as Astronomy from "astronomy-engine";

export const WINDOW_DAYS = 183;                 // past and future half-width
export const WINDOW_SPAN = WINDOW_DAYS * 2;     // total length in days

const DAY_MS = 86400000;

/* ---------------------------------------------------------
   Seasons
--------------------------------------------------------- */

// Order of the four turning points through a calendar year.
// kind 0 = March equinox, 1 = June solstice,
//      2 = September equinox, 3 = December solstice.
export const SEASON_NAMES = ["Spring", "Summer", "Autumn", "Winter"];
export const SEASON_EMOJI = { Spring: "🌱", Summer: "☀️", Autumn: "🍂", Winter: "❄️" };

/** Season (Spring/Summer/Autumn/Winter) that BEGINS at turning point `kind`. */
export function seasonOfKind(kind, hemisphere = "north") {
    const k = ((kind % 4) + 4) % 4;
    return SEASON_NAMES[hemisphere === "south" ? (k + 2) % 4 : k];
}

/** "Summer Solstice", "Autumn Equinox", ... for a turning point. */
export function turningPointName(kind, hemisphere = "north") {
    const k = ((kind % 4) + 4) % 4;
    return `${seasonOfKind(k, hemisphere)} ${k % 2 === 0 ? "Equinox" : "Solstice"}`;
}

export function turningPointEmoji(kind, hemisphere = "north") {
    return SEASON_EMOJI[seasonOfKind(kind, hemisphere)];
}

/* ---------------------------------------------------------
   Dates <-> day positions
--------------------------------------------------------- */

const localDayNumber = date =>
    Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);

/** Local noon of the calendar day containing `date`. */
export function localNoon(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
}

/** Days from `today`'s local noon to `date` (local calendar days, fractional within the day). */
export function dayPosition(date, today) {
    const wholeDays = localDayNumber(date) - localDayNumber(today);
    const secondsIntoDay =
        date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds() + date.getMilliseconds() / 1000;
    return wholeDays + secondsIntoDay / 86400 - 0.5;
}

/** Local noon of the day `offset` whole days from `today`. */
export function dateFromOffset(today, offset) {
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + Math.round(offset), 12, 0, 0);
}

/** Position along the path, 0 (six months ago) to 1 (six months ahead). */
export const pathFraction = pos => (pos + WINDOW_DAYS) / WINDOW_SPAN;
export const positionFromFraction = f => f * WINDOW_SPAN - WINDOW_DAYS;

/** Whole-day offset (clamped to the window) for a coordinate along the helix axis. */
export function offsetFromAxis(coord, axisStart, axisEnd) {
    if (axisEnd === axisStart) return 0;
    const f = (coord - axisStart) / (axisEnd - axisStart);
    const pos = positionFromFraction(Math.min(1, Math.max(0, f)));
    return Math.min(WINDOW_DAYS, Math.max(-WINDOW_DAYS, Math.round(pos)));
}

/* ---------------------------------------------------------
   Turning points (equinoxes and solstices)
--------------------------------------------------------- */

/**
 * Turning points for the years either side of `today`, in
 * chronological order. Each is { kind, date, pos } with `pos`
 * the day position relative to `today`.
 */
export function turningPoints(today) {
    const year = today.getFullYear();
    const out = [];
    for (let y = year - 1; y <= year + 1; y++) {
        const s = Astronomy.Seasons(y);
        [s.mar_equinox, s.jun_solstice, s.sep_equinox, s.dec_solstice].forEach((t, kind) => {
            const date = t.date;
            out.push({ kind, year: y, date, pos: dayPosition(date, today) });
        });
    }
    return out.sort((a, b) => a.date - b.date);
}

/** Turning points that fall inside the visible window. */
export function windowTurningPoints(today) {
    return turningPoints(today).filter(p => p.pos >= -WINDOW_DAYS && p.pos <= WINDOW_DAYS);
}

/**
 * The turning point that began the season containing `pos`,
 * and the next one. { previous, next }.
 */
export function surroundingTurningPoints(pos, points) {
    let previous = points[0];
    let next = points[points.length - 1];
    for (let i = 0; i < points.length - 1; i++) {
        if (points[i].pos <= pos && pos < points[i + 1].pos) {
            previous = points[i];
            next = points[i + 1];
            break;
        }
    }
    return { previous, next };
}

/**
 * Sun's angle through the year in radians: 0 at the March
 * equinox, π/2 at the June solstice, π at the September equinox,
 * 3π/2 at the December solstice. Linear in time between turning
 * points so each lands exactly on a quarter turn.
 */
export function sunAngle(pos, points) {
    let i = 0;
    while (i < points.length - 2 && pos >= points[i + 1].pos) i++;
    const a = points[i];
    const b = points[i + 1];
    // kinds run in sequence, so each step is a quarter turn
    const base = a.kind * (Math.PI / 2);
    const t = (pos - a.pos) / (b.pos - a.pos);
    // (outside the first/last point this extrapolates linearly)
    return base + t * (Math.PI / 2);
}

/**
 * Warmth phase of the helix: 0 at the height of summer for the
 * given hemisphere, π at the depth of winter. The path is drawn as
 * cos(phase), so summer always sits at the "warm" edge.
 */
export function warmthPhase(pos, points, hemisphere = "north") {
    const summerAngle = hemisphere === "south" ? 1.5 * Math.PI : 0.5 * Math.PI;
    return sunAngle(pos, points) - summerAngle;
}

/* ---------------------------------------------------------
   Moon (new / full moons across the window)
--------------------------------------------------------- */

/** New and full moons inside the window: [{ type, date, pos }]. */
export function moonDots(today) {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - WINDOW_DAYS - 1);
    const out = [];
    for (const [phase, type] of [[0, "new"], [180, "full"]]) {
        let t = Astronomy.SearchMoonPhase(phase, start, 40);
        while (t) {
            const date = t.date;
            const pos = dayPosition(date, today);
            if (pos > WINDOW_DAYS) break;
            if (pos >= -WINDOW_DAYS) out.push({ type, date, pos });
            t = Astronomy.SearchMoonPhase(phase, new Date(date.getTime() + 20 * DAY_MS), 40);
        }
    }
    return out.sort((a, b) => a.pos - b.pos);
}

/** { emoji, lit (0..1), name } for the moon at `date`. */
export function moonInfo(date) {
    const angle = Astronomy.MoonPhase(date);                // 0 new, 180 full
    const lit = (1 - Math.cos((angle * Math.PI) / 180)) / 2;
    const names = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous",
        "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
    const emojis = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"];
    const i = Math.round(angle / 45) % 8;
    return { emoji: emojis[i], name: names[i], lit };
}

/* ---------------------------------------------------------
   Hemisphere detection
--------------------------------------------------------- */

export const HEMISPHERE_KEY = "paulCalendar.helixHemisphere";

const SOUTH_PREFIXES = ["Australia/", "Antarctica/", "America/Argentina/"];

const SOUTH_ZONES = new Set([
    // Oceania
    "Pacific/Auckland", "Pacific/Chatham", "Pacific/Fiji", "Pacific/Tongatapu", "Pacific/Apia",
    "Pacific/Pago_Pago", "Pacific/Tahiti", "Pacific/Marquesas", "Pacific/Gambier",
    "Pacific/Noumea", "Pacific/Port_Moresby", "Pacific/Guadalcanal", "Pacific/Efate", "Pacific/Norfolk",
    "Pacific/Easter", "Pacific/Galapagos", "Pacific/Rarotonga", "Pacific/Niue", "Pacific/Wallis",
    "Pacific/Fakaofo", "Pacific/Pitcairn", "Pacific/Funafuti", "Pacific/Bougainville",
    // South America
    "America/Santiago", "America/Punta_Arenas", "America/Buenos_Aires", "America/Cordoba", "America/Mendoza",
    "America/Sao_Paulo", "America/Montevideo", "America/Asuncion", "America/La_Paz", "America/Lima",
    "America/Bahia", "America/Fortaleza", "America/Recife", "America/Manaus", "America/Cuiaba",
    "America/Campo_Grande", "America/Porto_Velho", "America/Rio_Branco", "America/Belem",
    "America/Maceio", "America/Araguaina", "America/Santarem", "America/Noronha", "America/Guayaquil",
    "Atlantic/Stanley", "Atlantic/South_Georgia", "Atlantic/St_Helena",
    // Africa and the Indian Ocean
    "Africa/Johannesburg", "Africa/Maputo", "Africa/Harare", "Africa/Lusaka", "Africa/Windhoek",
    "Africa/Gaborone", "Africa/Maseru", "Africa/Mbabane", "Africa/Lubumbashi", "Africa/Luanda",
    "Africa/Blantyre", "Africa/Dar_es_Salaam", "Africa/Nairobi", "Africa/Kinshasa", "Africa/Brazzaville",
    "Africa/Kigali", "Africa/Bujumbura", "Indian/Antananarivo", "Indian/Mauritius", "Indian/Reunion",
    "Indian/Mahe", "Indian/Comoro", "Indian/Mayotte", "Indian/Chagos", "Indian/Christmas",
    "Indian/Cocos", "Indian/Kerguelen",
    // Indonesia / Timor-Leste (south of the equator)
    "Asia/Jakarta", "Asia/Makassar", "Asia/Dili"
]);

/** "north" or "south" for an IANA time zone name, or null if there's no zone. */
export function hemisphereFromTimeZone(tz) {
    if (!tz || typeof tz !== "string") return null;
    if (SOUTH_PREFIXES.some(p => tz.startsWith(p))) return "south";
    return SOUTH_ZONES.has(tz) ? "south" : "north";
}

export function hemisphereFromLatitude(lat) {
    if (typeof lat !== "number" || !Number.isFinite(lat)) return null;
    return lat < 0 ? "south" : "north";
}

const isHemisphere = v => v === "north" || v === "south";

/**
 * Pure decision: manual override > latitude (device location,
 * live or last known) > time zone > north.
 * Returns { hemisphere, source }.
 */
export function chooseHemisphere({ override, latitude, timeZone } = {}) {
    if (isHemisphere(override)) return { hemisphere: override, source: "manual" };
    const byLat = hemisphereFromLatitude(latitude);
    if (byLat) return { hemisphere: byLat, source: "location" };
    const byZone = hemisphereFromTimeZone(timeZone);
    if (byZone) return { hemisphere: byZone, source: "timezone" };
    return { hemisphere: "north", source: "default" };
}

/* ---------------------------------------------------------
   Moon phase for the helix's moon marker
--------------------------------------------------------- */

/**
 * Moon phase at `date` as drawn by a person in the given hemisphere:
 *   angle   0..360 (0 new, 90 first quarter, 180 full, 270 last quarter)
 *   lit     illuminated fraction 0..1
 *   waxing  true between new and full
 *   litSide "right" or "left" on screen. Northern viewers see the
 *           waxing Moon lit on the right; southern viewers see it
 *           flipped (lit on the left).
 */
export function moonPhaseShape(date, hemisphere = "north") {
    const angle = ((Astronomy.MoonPhase(date) % 360) + 360) % 360;
    const lit = Astronomy.Illumination(Astronomy.Body.Moon, date).phase_fraction;
    const waxing = angle < 180;
    const rightWhenNorth = waxing;
    const litRight = hemisphere === "south" ? !rightWhenNorth : rightWhenNorth;
    return { angle, lit, waxing, litSide: litRight ? "right" : "left" };
}

/**
 * SVG path (local coords, centre 0,0) of the lit part of a Moon disc.
 * Lit area = lit-side half disc + terminator half-ellipse.
 */
export function moonLitPath(r, lit, litSide) {
    const k = 1 - 2 * Math.min(1, Math.max(0, lit));     // +1 new … -1 full
    const s = litSide === "left" ? -1 : 1;
    const limbSweep = s > 0 ? 1 : 0;                     // top → bottom along the lit limb
    const termSweep = (s * k) > 0 ? 0 : 1;                // bottom → top along the terminator
    const rx = Math.abs(k) * r;
    const R = r.toFixed(2);
    return `M0 ${-R} A${R} ${R} 0 0 ${limbSweep} 0 ${R} A${rx.toFixed(2)} ${R} 0 0 ${termSweep} 0 ${-R} Z`;
}
