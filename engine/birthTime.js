//==========================================================
// BIRTH TIME → UTC
//
// Converts a wall-clock time in any IANA zone to a UTC Date,
// using the runtime's Intl time zone data for historical
// offsets and daylight saving time.
//==========================================================

const dtfCache = new Map();

function formatterFor(timeZone) {
    let f = dtfCache.get(timeZone);
    if (!f) {
        f = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hourCycle: "h23",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
        dtfCache.set(timeZone, f);
    }
    return f;
}

// Wall-clock parts of a UTC instant in a zone.
export function zonedParts(utcMs, timeZone) {
    const p = {};
    for (const { type, value } of formatterFor(timeZone).formatToParts(new Date(utcMs))) {
        p[type] = value;
    }
    return {
        year: Number(p.year),
        month: Number(p.month),
        day: Number(p.day),
        hour: Number(p.hour) % 24,
        minute: Number(p.minute),
        second: Number(p.second)
    };
}

// Offset (minutes east of UTC) in effect in a zone at a UTC instant.
export function tzOffsetMinutes(utcMs, timeZone) {
    const p = zonedParts(utcMs, timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

// Local wall time in a zone → UTC Date. A time skipped by a DST
// jump resolves forward (2:30 → 3:30); a repeated time takes the
// earlier (daylight) instant.
export function zonedTimeToUtc(year, month, day, hour, minute, timeZone) {
    const wall = Date.UTC(year, month - 1, day, hour, minute);
    const o1 = tzOffsetMinutes(wall - 12 * 3600e3, timeZone);
    const o2 = tzOffsetMinutes(wall + 12 * 3600e3, timeZone);
    const a = wall - o1 * 60000;
    const b = wall - o2 * 60000;
    const ok = t => {
        const p = zonedParts(t, timeZone);
        return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) === wall;
    };
    if (ok(a)) return new Date(Math.min(a, ok(b) ? b : a));
    if (ok(b)) return new Date(b);
    // In a gap: shift forward by the size of the jump.
    return new Date(wall - o1 * 60000);
}
