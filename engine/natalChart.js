//==========================================================
// NATAL CHART
//
// Tropical positions (true ecliptic of date) via astronomy-engine,
// ascendant from local sidereal time, whole-sign houses, Lahiri
// sidereal Moon, nakshatra, Vimshottari dasha, and tara bala.
//==========================================================

import * as Astronomy from "astronomy-engine";

export const SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];
export const RASHIS = [
    "Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
    "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"
];
export const NAKSHATRA_NAMES = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
    "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
    "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
    "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
    "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"
];
export const BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];

const NAK = 360 / 27;
const norm = x => ((x % 360) + 360) % 360;
const rad = Math.PI / 180;

export const signOf = lon => Math.floor(norm(lon) / 30);

export function bodyLongitude(body, date) {
    const t = new Astronomy.AstroTime(date);
    if (body === "Sun") return norm(Astronomy.SunPosition(t).elon);
    if (body === "Moon") return norm(Astronomy.EclipticGeoMoon(t).lon);
    return norm(Astronomy.Ecliptic(Astronomy.GeoVector(body, t, true)).elon);
}

export function positions(date) {
    const out = {};
    for (const b of BODIES) out[b] = bodyLongitude(b, date);
    return out;
}

export function ascendant(date, latitude, longitude) {
    const t = new Astronomy.AstroTime(date);
    const ramc = norm(Astronomy.SiderealTime(t) * 15 + longitude) * rad;
    const eps = Astronomy.e_tilt(t).tobl * rad;
    const phi = latitude * rad;
    return norm(Math.atan2(
        Math.cos(ramc),
        -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))
    ) / rad);
}

// Lahiri ayanamsa, linear: 23.853° at J2000, ~50.3"/year.
export function lahiriAyanamsa(date) {
    const years = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 864e5);
    return 23.853 + 0.013969 * years;
}

export const sidereal = (lon, date) => norm(lon - lahiriAyanamsa(date));
export const nakshatraIndex = sid => Math.floor(norm(sid) / NAK) % 27;

//----------------------------------------------------------
// Vimshottari dasha
//----------------------------------------------------------

export const DASHA_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const DASHA_YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17];
const YEAR_MS = 365.25 * 864e5;

export function vimshottari(birthDate, moonSidereal, atDate) {
    const lon = norm(moonSidereal);
    const nak = Math.floor(lon / NAK);
    const frac = (lon - nak * NAK) / NAK;
    let lord = nak % 9;
    let start = birthDate.getTime() - frac * DASHA_YEARS[lord] * YEAR_MS;
    const at = atDate.getTime();
    for (let guard = 0; guard < 40; guard++) {
        const len = DASHA_YEARS[lord] * YEAR_MS;
        if (at < start + len) {
            let s = start;
            for (let k = 0; k < 9; k++) {
                const sub = (lord + k) % 9;
                const sLen = len * DASHA_YEARS[sub] / 120;
                if (at < s + sLen || k === 8) {
                    return {
                        maha: DASHA_LORDS[lord],
                        mahaStart: new Date(start),
                        mahaEnd: new Date(start + len),
                        antar: DASHA_LORDS[sub],
                        antarStart: new Date(s),
                        antarEnd: new Date(s + sLen),
                        birthBalanceYears: DASHA_YEARS[nak % 9] * (1 - frac)
                    };
                }
                s += sLen;
            }
        }
        start += len;
        lord = (lord + 1) % 9;
    }
    return null;
}

//----------------------------------------------------------
// Tara bala: 1 Janma … 9 Parama Mitra
//----------------------------------------------------------

export const TARAS = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Mitra", "Parama Mitra"];

export function taraBala(natalNak, transitNak) {
    const count = ((transitNak - natalNak + 27) % 27) + 1;
    const index = (count - 1) % 9;
    return { count, index, name: TARAS[index] };
}

//----------------------------------------------------------
// Natal chart
//----------------------------------------------------------

export function natalChart(birthUtc, latitude, longitude, timeKnown) {
    const pos = positions(birthUtc);
    const asc = timeKnown ? ascendant(birthUtc, latitude, longitude) : null;
    const moonSid = sidereal(pos.Moon, birthUtc);
    const moonNak = nakshatraIndex(moonSid);
    return {
        birthUtc,
        timeKnown,
        positions: pos,
        sunSign: signOf(pos.Sun),
        moonSign: signOf(pos.Moon),
        asc,
        ascSign: asc == null ? null : signOf(asc),
        moonSidereal: moonSid,
        moonNakshatra: moonNak,
        moonRashi: signOf(moonSid),
        lagna: asc == null ? null : signOf(sidereal(asc, birthUtc))
    };
}

//----------------------------------------------------------
// Transits to natal Sun, Moon, Ascendant
//----------------------------------------------------------

const ASPECTS = [
    { name: "conjunction", angle: 0 },
    { name: "sextile", angle: 60 },
    { name: "square", angle: 90 },
    { name: "trine", angle: 120 },
    { name: "opposition", angle: 180 }
];
const ORB = { Sun: 3, Moon: 5, Mercury: 3, Venus: 3, Mars: 3, Jupiter: 2.5, Saturn: 2.5 };
const WEIGHT = { Sun: 3, Moon: 2, Mercury: 2.5, Venus: 3, Mars: 4, Jupiter: 4.5, Saturn: 5 };
const TARGET_WEIGHT = { Sun: 1, Moon: 1, Asc: 0.8 };

export function findTransits(chart, atDate) {
    const now = positions(atDate);
    const targets = [["Sun", chart.positions.Sun], ["Moon", chart.positions.Moon]];
    if (chart.asc != null) targets.push(["Asc", chart.asc]);
    const hits = [];
    for (const body of BODIES) {
        for (const [target, natal] of targets) {
            const sep = Math.abs(((now[body] - natal + 540) % 360) - 180);
            for (const a of ASPECTS) {
                const orb = Math.abs(sep - a.angle);
                if (orb <= ORB[body]) {
                    hits.push({
                        body, target, aspect: a.name, orb,
                        score: WEIGHT[body] * (1 - orb / ORB[body] * 0.6) + TARGET_WEIGHT[target]
                    });
                }
            }
        }
    }
    hits.sort((x, y) => y.score - x.score);
    const moonHouse = chart.ascSign == null ? null : ((signOf(now.Moon) - chart.ascSign + 12) % 12) + 1;
    return { now, hits, moonHouse };
}
