//==========================================================
// PERSONAL WOO READING
//
// Blends the device's tarot draw (see wooDraw.js) with the
// user's own chart: Western transits, Vedic tara bala and
// dasha, and the BaZi day master against today's day pillar.
// Everything is read for the moment of the draw, so a reading
// holds steady for as long as that draw lasts.
//==========================================================

import { seededRandom, pickTarot, tarotCard } from "./wooReading.js";
import { zonedTimeToUtc } from "./birthTime.js";
import {
    natalChart, findTransits, sidereal, nakshatraIndex, taraBala,
    vimshottari, SIGNS, RASHIS, NAKSHATRA_NAMES
} from "./natalChart.js";
import { getFourPillars, dayPillar, elementRelation, STEMS } from "./baZi.js";

const ASPECT_VERB = {
    conjunction: "meets",
    sextile: "sextiles",
    square: "squares",
    trine: "trines",
    opposition: "opposes"
};
const ASPECT_TONE = {
    conjunction: "a strong pull toward",
    sextile: "a small opening for",
    square: "some friction around",
    trine: "an easy flow for",
    opposition: "a balancing act around"
};
const BODY_GERUND = {
    Sun: "shining a light on",
    Moon: "stirring",
    Mercury: "thinking through",
    Venus: "softening",
    Mars: "energizing",
    Jupiter: "widening",
    Saturn: "steadying"
};
const TARGET = {
    Sun: ["Sun", "your sense of purpose"],
    Moon: ["Moon", "your feelings"],
    Asc: ["Ascendant", "how you meet the world"]
};
const HOUSE = [
    "", "self", "resources", "messages", "home", "joy", "daily work",
    "partnership", "depths", "far horizons", "calling", "friends", "rest"
];
const ORD = n => n + ([, "st", "nd", "rd"][n % 10 > 3 || Math.floor(n % 100 / 10) === 1 ? 0 : n % 10] || "th");

const TARA_NOTE = [
    "a day to stay close to yourself",
    "a day that favors gain",
    "go gently around obstacles",
    "a day of ease and safety",
    "skip needless contests",
    "steady effort pays off",
    "rest rather than push",
    "friendly support is near",
    "the warmest of allies"
];
const BAZI_NOTE = {
    same: ["mirrors", "a companion day, good for allies"],
    resource: ["nourishes", "lean on support and learning"],
    output: ["draws on", "express and create, but pace yourself"],
    wealth: ["is shaped by", "practical wins are within reach"],
    power: ["presses on", "keep structure light and steady"]
};


// profile: { date:"YYYY-MM-DD", time:"HH:MM"|null, city:{lat,lon,tz,...} }
export function profileBirth(profile) {
    const [y, mo, d] = profile.date.split("-").map(Number);
    const timeKnown = !!profile.time;
    const [h, mi] = timeKnown ? profile.time.split(":").map(Number) : [12, 0];
    return {
        utc: zonedTimeToUtc(y, mo, d, h, mi, profile.city.tz),
        local: { year: y, month: mo, day: d, hour: h, minute: mi },
        timeKnown
    };
}

const chartCache = new Map();

export function getPersonalChart(profile) {
    const key = JSON.stringify([profile.date, profile.time, profile.city.lat, profile.city.lon, profile.city.tz]);
    let c = chartCache.get(key);
    if (!c) {
        const birth = profileBirth(profile);
        c = {
            birth,
            natal: natalChart(birth.utc, profile.city.lat, profile.city.lon, birth.timeKnown),
            pillars: getFourPillars(birth.utc, birth.local, birth.timeKnown)
        };
        chartCache.set(key, c);
    }
    return c;
}

// Pick one of the strongest few transits, weighted by strength, so
// a long slow transit does not repeat from draw to draw.
function chooseTransit(hits, rand) {
    const top = hits.slice(0, 3);
    if (!top.length) return null;
    const w = top.map(h => h.score);
    let r = rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < top.length; i++) {
        if ((r -= w[i]) <= 0) return top[i];
    }
    return top[0];
}

function westernLine(natal, transits, rand) {
    const hit = chooseTransit(transits.hits, rand);
    const house = transits.moonHouse
        ? `the Moon crosses your ${ORD(transits.moonHouse)} house of ${HOUSE[transits.moonHouse]}`
        : null;
    if (!hit) {
        return house
            ? `No major transit touches your Sun or Moon today, and ${house}.`
            : `The sky is quiet around your natal Sun and Moon; trust your ${SIGNS[natal.sunSign]} instincts.`;
    }
    const [tName, tTheme] = TARGET[hit.target];
    const body = hit.body === "Moon" ? "The Moon" : hit.body;
    const base = `${body} ${ASPECT_VERB[hit.aspect]} your natal ${tName}, ${ASPECT_TONE[hit.aspect]} ${BODY_GERUND[hit.body]} ${tTheme}`;
    return house ? `${base}, while ${house}.` : `${base}.`;
}

// Local civil date on the device (the day pillar turns at the
// user's own midnight).
export function deviceDay(date) {
    return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

// tarot: { index, reversed } from the device's draw. The Western,
// Vedic, and Chinese lines are read for the draw moment `date`.
export function buildPersonalReading(date, profile, tarot = null) {
    const when = date instanceof Date ? date : new Date(date);
    tarot = tarotCard(tarot?.index ?? pickTarot(when).index, tarot?.reversed ?? false);
    const at = when;
    const { natal, pillars } = getPersonalChart(profile);

    const transits = findTransits(natal, at);
    const rand = seededRandom(`draw:${when.getTime()}|${tarot.index}|${profile.date}|${profile.time}|${profile.city.lat}`);
    const western = westernLine(natal, transits, rand);

    const transitNak = nakshatraIndex(sidereal(transits.now.Moon, at));
    const tara = taraBala(natal.moonNakshatra, transitNak);
    const dasha = vimshottari(natal.birthUtc, natal.moonSidereal, at);
    const vedic = `Today's Moon in ${NAKSHATRA_NAMES[transitNak]} is a ${tara.name} tara from your ${NAKSHATRA_NAMES[natal.moonNakshatra]} Moon, ${TARA_NOTE[tara.index]}, within your ${dasha.maha}–${dasha.antar} period.`;

    const local = deviceDay(when);
    const today = dayPillar(local.year, local.month, local.day);
    const dm = pillars.dayMaster;
    const rel = elementRelation(dm.element, today.element);
    const [verb, hint] = BAZI_NOTE[rel];
    const chinese = `This ${today.name} (${today.element}) day ${verb} your ${STEMS[dm.stem]} ${dm.element} day master, ${hint}.`;

    const segments = [
        { kind: "tarot", text: tarot.meaning },
        { kind: "plain", text: " " },
        { kind: "western", text: western },
        { kind: "plain", text: " " },
        { kind: "chinese", text: chinese },
        { kind: "plain", text: " " },
        { kind: "vedic", text: vedic }
    ];

    const placements = [
        `☉ ${SIGNS[natal.sunSign]}`,
        `☽ ${SIGNS[natal.moonSign]}`,
        natal.ascSign != null ? `Asc ${SIGNS[natal.ascSign]}` : null,
        `${NAKSHATRA_NAMES[natal.moonNakshatra]} (${RASHIS[natal.moonRashi]})`,
        natal.lagna != null ? `Lagna ${RASHIS[natal.lagna]}` : null,
        `${STEMS[dm.stem]} ${dm.element}`
    ].filter(Boolean).join(" · ");

    return {
        tarot, at, natal, pillars, transits, tara, dasha,
        today, relation: rel, segments, placements,
        timeKnown: natal.timeKnown,
        plainText: segments.map(s => s.text).join("")
    };
}
