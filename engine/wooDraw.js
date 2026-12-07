//==========================================================
// WOO TAROT DRAW
//
// One truly random tarot draw per device, made when the card is
// revealed. It stays until 8 hours have passed or the device's
// local midnight arrives, whichever comes first. Then the card
// closes, and the next tap draws again.
//==========================================================

export const DRAW_LIMIT_MS = 8 * 3600e3;

// Uniform integer in [0, n) from crypto.getRandomValues, with
// rejection sampling so no value is favored.
export function randomInt(n, cryptoObj = globalThis.crypto) {
    const range = 0x100000000;
    const limit = range - (range % n);
    const buf = new Uint32Array(1);
    do {
        cryptoObj.getRandomValues(buf);
    } while (buf[0] >= limit);
    return buf[0] % n;
}

// The first local midnight strictly after `date`, in `timeZone`.
export function nextLocalMidnight(date, timeZone) {
    const parts = {};
    for (const { type, value } of new Intl.DateTimeFormat("en-US", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(date)) parts[type] = value;
    const nextDay = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) + 1));
    return zonedMidnight(nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate(), timeZone);
}

// Local 00:00 of a civil date as a UTC instant. Zones that spring
// forward at midnight have no 00:00; the clock jumps to 01:00.
function zonedMidnight(y, m, d, timeZone) {
    const wall = Date.UTC(y, m - 1, d);
    const offsets = new Set();
    for (const h of [-36, -12, 0, 12, 36]) offsets.add(offsetAt(wall + h * 3600e3, timeZone));
    const candidates = [...offsets].map(o => wall - o).sort((a, b) => a - b);
    for (const t of candidates) {
        if (localWall(t, timeZone) === wall) return new Date(t);
    }
    return new Date(candidates[candidates.length - 1]);
}

function localParts(ms, timeZone) {
    const p = {};
    for (const { type, value } of new Intl.DateTimeFormat("en-US", {
        timeZone, hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).formatToParts(new Date(ms))) p[type] = value;
    return p;
}

function localWall(ms, timeZone) {
    const p = localParts(ms, timeZone);
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}

function offsetAt(ms, timeZone) {
    return localWall(ms, timeZone) - Math.floor(ms / 1000) * 1000;
}

export function deviceTimeZone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
        return "UTC";
    }
}

export function drawExpiry(drawnAt, timeZone = deviceTimeZone()) {
    const eightHours = drawnAt.getTime() + DRAW_LIMIT_MS;
    const midnight = nextLocalMidnight(drawnAt, timeZone).getTime();
    return new Date(Math.min(eightHours, midnight));
}

export function createDraw(now = new Date(), {
    timeZone = deviceTimeZone(),
    random = randomInt,
    cardCount = 78
} = {}) {
    return {
        v: 1,
        cardIndex: random(cardCount),
        reversed: random(2) === 1,
        drawnAt: now.getTime(),
        expiresAt: drawExpiry(now, timeZone).getTime()
    };
}

export function isDrawActive(draw, now = new Date(), cardCount = 78) {
    return !!draw && draw.v === 1 &&
        Number.isInteger(draw.cardIndex) && draw.cardIndex >= 0 && draw.cardIndex < cardCount &&
        Number.isFinite(draw.drawnAt) && Number.isFinite(draw.expiresAt) &&
        now.getTime() >= draw.drawnAt - 5 * 60e3 &&
        now.getTime() < draw.expiresAt;
}
