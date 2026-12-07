//==========================================================
// WOO READING
//
// A short, blended companion reading from four quiet systems.
// All tables are local. The tarot draw is seeded by the
// America/New_York calendar date and 8-hour block.
//==========================================================

import * as Astronomy from "astronomy-engine";

const TZ = "America/New_York";
const DEG_PER_NAKSHATRA = 360 / 27;

//----------------------------------------------------------
// Time in America/New_York
//----------------------------------------------------------

export function getNyParts(date) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-US", {
            timeZone: TZ,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            weekday: "short",
            hourCycle: "h23"
        }).formatToParts(date).map(p => [p.type, p.value])
    );
    let hour = Number(parts.hour);
    if (hour === 24) hour = 0;
    return {
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
        hour,
        weekday: parts.weekday,
        dateKey: `${parts.year}-${parts.month}-${parts.day}`
    };
}

export function getTarotBlock(date) {
    const ny = getNyParts(date);
    const blockIndex = Math.min(2, Math.floor(ny.hour / 8));
    return {
        ...ny,
        blockIndex,
        blockKey: `${ny.dateKey}|${blockIndex}`
    };
}

//----------------------------------------------------------
// Seeded pick
//----------------------------------------------------------

export function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
        a |= 0;
        a = a + 0x6D2B79F5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

export function seededRandom(seedText) {
    return mulberry32(hashString(String(seedText)));
}

//----------------------------------------------------------
// Tarot — 78 upright cards, one-line meanings
//----------------------------------------------------------

const TAROT = [
    ["The Fool", "A fresh step, taken lightly."],
    ["The Magician", "The tools are already in your hands."],
    ["The High Priestess", "Listen for what is not yet said."],
    ["The Empress", "Let something grow without forcing it."],
    ["The Emperor", "A steady structure will help."],
    ["The Hierophant", "Old wisdom still has a door open."],
    ["The Lovers", "Choose what you can stand beside."],
    ["The Chariot", "Direction matters more than speed."],
    ["Strength", "Soft courage will go farther today."],
    ["The Hermit", "A little solitude will clear the glass."],
    ["Wheel of Fortune", "The turn is already underway."],
    ["Justice", "Balance the scale before you step."],
    ["The Hanged Man", "Pause; the view is better from here."],
    ["Death", "Let an old skin fall away kindly."],
    ["Temperance", "Mix the day in gentle proportions."],
    ["The Devil", "Notice what binds you, then loosen it."],
    ["The Tower", "Something false may need to fall."],
    ["The Star", "A quiet hope is enough to steer by."],
    ["The Moon", "Trust the path you can only half see."],
    ["The Sun", "Warmth returns when you let it in."],
    ["Judgement", "A clear call is waiting for an answer."],
    ["The World", "A circle wants to close, kindly."],
    ["Ace of Wands", "A spark wants a little air."],
    ["Two of Wands", "Look farther than the near plan."],
    ["Three of Wands", "What you sent out is beginning to answer."],
    ["Four of Wands", "Mark a small arrival with thanks."],
    ["Five of Wands", "Friction can sharpen, not just bruise."],
    ["Six of Wands", "Take the quiet win without apology."],
    ["Seven of Wands", "Hold your ground with a calm spine."],
    ["Eight of Wands", "Let the message travel quickly."],
    ["Nine of Wands", "You are closer than the tiredness says."],
    ["Ten of Wands", "Set one burden down before noon."],
    ["Page of Wands", "Follow the idea that feels alive."],
    ["Knight of Wands", "Move, but leave room to turn."],
    ["Queen of Wands", "Warm confidence is a gift you can offer."],
    ["King of Wands", "Lead with vision, not volume."],
    ["Ace of Cups", "A feeling wants a gentle yes."],
    ["Two of Cups", "Meet someone halfway, honestly."],
    ["Three of Cups", "Share the table; joy likes company."],
    ["Four of Cups", "Look again — the offer may be quieter."],
    ["Five of Cups", "Grief is real; so is what remains."],
    ["Six of Cups", "A kind memory can still nourish you."],
    ["Seven of Cups", "Choose one dream and give it a body."],
    ["Eight of Cups", "It is all right to walk toward quieter water."],
    ["Nine of Cups", "Let a simple wish be enough."],
    ["Ten of Cups", "Belonging is built in small kindnesses."],
    ["Page of Cups", "A tender surprise is at the door."],
    ["Knight of Cups", "Lead with the heart, and stay sincere."],
    ["Queen of Cups", "Feel deeply, and keep a still center."],
    ["King of Cups", "Steady the waters for yourself and others."],
    ["Ace of Swords", "A clean truth wants naming."],
    ["Two of Swords", "You can wait, but not forever, for clarity."],
    ["Three of Swords", "Let the ache be honest, then breathe."],
    ["Four of Swords", "Rest is a form of wisdom today."],
    ["Five of Swords", "Winning is not worth every cost."],
    ["Six of Swords", "The crossing is quiet, and it helps."],
    ["Seven of Swords", "Be careful what you carry in secret."],
    ["Eight of Swords", "The bind is looser than it looks."],
    ["Nine of Swords", "The night worry is larger than the day."],
    ["Ten of Swords", "This ending is already on the ground."],
    ["Page of Swords", "Ask the sharp question, gently."],
    ["Knight of Swords", "Swift thought — leave room for kindness."],
    ["Queen of Swords", "Clear seeing is a kindness of its own."],
    ["King of Swords", "Let reason serve what is fair."],
    ["Ace of Pentacles", "A seed of the practical is in your palm."],
    ["Two of Pentacles", "Keep the rhythm; both sides can move."],
    ["Three of Pentacles", "Good work likes a second pair of eyes."],
    ["Four of Pentacles", "Hold on, but not so tight it cannot breathe."],
    ["Five of Pentacles", "Help is nearer than the cold suggests."],
    ["Six of Pentacles", "Give or receive — both keep the circle."],
    ["Seven of Pentacles", "Patience is part of the harvest."],
    ["Eight of Pentacles", "The craft itself is the quiet reward."],
    ["Nine of Pentacles", "Enjoy what you have tended."],
    ["Ten of Pentacles", "Think in seasons longer than this week."],
    ["Page of Pentacles", "Study the small, useful thing."],
    ["Knight of Pentacles", "Slow and faithful still arrives."],
    ["Queen of Pentacles", "Make the ordinary feel cared for."],
    ["King of Pentacles", "Build something that can last."]
];

export function pickTarot(date, rand = seededRandom(getTarotBlock(date).blockKey)) {
    const index = Math.floor(rand() * TAROT.length) % TAROT.length;
    const [name, meaning] = TAROT[index];
    return { index, name, meaning };
}

//----------------------------------------------------------
// Western — tropical Sun sign, light weekday flavor
//----------------------------------------------------------

const ZODIAC = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const SUN_NOTES = {
    Aries: "Under Aries, a clean start wants a little fire.",
    Taurus: "Under Taurus, the day favors the slow and the solid.",
    Gemini: "Under Gemini, curiosity is the best compass.",
    Cancer: "Under Cancer, tend the near and the dear.",
    Leo: "Under Leo, a warm heart is worth showing.",
    Virgo: "Under Virgo, a small improvement counts as grace.",
    Libra: "Under Libra, seek the balance that feels like peace.",
    Scorpio: "Under Scorpio, go one layer deeper, then rest.",
    Sagittarius: "Under Sagittarius, the air wants a longer view.",
    Capricorn: "Under Capricorn, steady work will have the last word.",
    Aquarius: "Under Aquarius, a fresh idea wants a friend.",
    Pisces: "Under Pisces, let kindness blur the hard edges."
};

const WEEKDAY_TAIL = {
    Sun: "and Sunday loosens the shoulders.",
    Mon: "and Monday likes a clean page.",
    Tue: "and Tuesday rewards a decisive step.",
    Wed: "and Wednesday is good for crossing wires.",
    Thu: "and Thursday lifts the gaze a little higher.",
    Fri: "and Friday wants a graceful close.",
    Sat: "and Saturday makes room for what you love."
};

export function tropicalLongitude(body, date) {
    const vec = Astronomy.GeoVector(body, new Astronomy.AstroTime(date), true);
    const ecl = Astronomy.Ecliptic(vec);
    return ((ecl.elon % 360) + 360) % 360;
}

export function getSunSign(date) {
    const lon = tropicalLongitude("Sun", date);
    const index = Math.floor(lon / 30) % 12;
    const name = ZODIAC[index];
    return { index, name, longitude: lon };
}

//----------------------------------------------------------
// Chinese — animal + element, lunar new year boundary
//----------------------------------------------------------

const ANIMALS = [
    "Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
    "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"
];

const ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"];

const ANIMAL_NOTES = {
    Rat: "favors a clever, careful move",
    Ox: "rewards patience and honest labor",
    Tiger: "asks for courage without a roar",
    Rabbit: "prefers a graceful, gentle path",
    Dragon: "invites a larger, luckier gesture",
    Snake: "values quiet wisdom and good timing",
    Horse: "favors a brave, forward step",
    Goat: "softens the day toward harmony",
    Monkey: "likes a playful, inventive turn",
    Rooster: "calls for clarity and a bright face",
    Dog: "honors loyalty close to home",
    Pig: "opens the door to simple plenty"
};

// Lunar New Year month/day, years 2020–2051 (app data range).
const LNY_START = 2020;
const LNY_MD = [
    [1,25],[2,12],[2,1],[1,22],[2,10],[1,29],[2,17],[2,6],
    [1,26],[2,13],[2,3],[1,23],[2,11],[1,31],[2,19],[2,8],
    [1,28],[2,15],[2,4],[1,24],[2,12],[2,1],[1,22],[2,10],
    [1,30],[2,17],[2,6],[1,26],[2,14],[2,2],[1,23],[2,11]
];

export function lunarNewYearDate(gregYear) {
    const i = gregYear - LNY_START;
    if (i < 0 || i >= LNY_MD.length) return null;
    const [m, d] = LNY_MD[i];
    return { year: gregYear, month: m, day: d };
}

export function getChineseYear(date) {
    const ny = getNyParts(date);
    let year = ny.year;
    const lny = lunarNewYearDate(year);
    if (lny) {
        if (ny.month < lny.month || (ny.month === lny.month && ny.day < lny.day)) {
            year -= 1;
        }
    } else if (ny.month === 1 || (ny.month === 2 && ny.day < 4)) {
        year -= 1;
    }
    const cycle = ((year - 4) % 60 + 60) % 60;
    const animal = ANIMALS[cycle % 12];
    const element = ELEMENTS[Math.floor((cycle % 10) / 2)];
    return {
        year,
        animal,
        element,
        name: `${element} ${animal}`,
        note: `The ${element} ${animal} year ${ANIMAL_NOTES[animal]}.`
    };
}

//----------------------------------------------------------
// Vedic — Lahiri nakshatra from sidereal Moon longitude
//----------------------------------------------------------

const NAKSHATRAS = [
    ["Ashwini", "The Moon in Ashwini favors a swift, healing start."],
    ["Bharani", "The Moon in Bharani asks you to carry only what is yours."],
    ["Krittika", "The Moon in Krittika helps you cut away the extra."],
    ["Rohini", "The Moon in Rohini keeps beauty close at hand."],
    ["Mrigashira", "The Moon in Mrigashira is restless in a useful way."],
    ["Ardra", "The Moon in Ardra can wash the air clean after weather."],
    ["Punarvasu", "The Moon in Punarvasu offers a second, kinder chance."],
    ["Pushya", "The Moon in Pushya is good for nourishing what you love."],
    ["Ashlesha", "The Moon in Ashlesha asks for honest, careful insight."],
    ["Magha", "The Moon in Magha remembers those who came before."],
    ["Purva Phalguni", "The Moon in Purva Phalguni makes room for delight."],
    ["Uttara Phalguni", "The Moon in Uttara Phalguni steadies a generous promise."],
    ["Hasta", "The Moon in Hasta favors skillful, handmade work."],
    ["Chitra", "The Moon in Chitra wants something well-shaped."],
    ["Swati", "The Moon in Swati moves like a flexible, independent wind."],
    ["Vishakha", "The Moon in Vishakha helps you aim at one true goal."],
    ["Anuradha", "The Moon in Anuradha deepens friendship and devotion."],
    ["Jyeshtha", "The Moon in Jyeshtha calls for quiet, elder courage."],
    ["Mula", "The Moon in Mula goes to the root, then lets go."],
    ["Purva Ashadha", "The Moon in Purva Ashadha lends a hopeful invincibility."],
    ["Uttara Ashadha", "The Moon in Uttara Ashadha favors a lasting victory."],
    ["Shravana", "The Moon in Shravana asks you to listen longer."],
    ["Dhanishta", "The Moon in Dhanishta likes rhythm, music, and share."],
    ["Shatabhisha", "The Moon in Shatabhisha is a good healer of hidden places."],
    ["Purva Bhadrapada", "The Moon in Purva Bhadrapada opens a fiercer sincerity."],
    ["Uttara Bhadrapada", "The Moon in Uttara Bhadrapada brings a deep, calm wisdom."],
    ["Revati", "The Moon in Revati shepherds you gently toward completion."]
];

// Lahiri (Chitrapsha) ayanamsa: ~23.853° at J2000, ~24.2° in 2026.
export function lahiriAyanamsa(date) {
    const jd = new Astronomy.AstroTime(date).ut + 2451545.0;
    const years = (jd - 2451545.0) / 365.25;
    return 23.853 + 0.013969 * years;
}

export function nakshatraIndex(siderealLon) {
    const lon = ((siderealLon % 360) + 360) % 360;
    return Math.floor(lon / DEG_PER_NAKSHATRA) % 27;
}

export function getNakshatra(date) {
    const tropical = tropicalLongitude("Moon", date);
    const ayanamsa = lahiriAyanamsa(date);
    const sidereal = ((tropical - ayanamsa) % 360 + 360) % 360;
    const index = nakshatraIndex(sidereal);
    const [name, note] = NAKSHATRAS[index];
    return { index, name, note, sidereal, tropical, ayanamsa };
}

//----------------------------------------------------------
// Blend into one short reading
//----------------------------------------------------------

export function buildWooReading(date) {
    const when = date instanceof Date ? date : new Date(date);
    const block = getTarotBlock(when);
    const rand = seededRandom(block.blockKey);
    const tarot = pickTarot(when, rand);
    const sun = getSunSign(when);
    const weekdayTail = WEEKDAY_TAIL[block.weekday] ?? "";
    const western = weekdayTail
        ? `${SUN_NOTES[sun.name].replace(/\.$/, "")}, ${weekdayTail}`
        : SUN_NOTES[sun.name];
    const chinese = getChineseYear(when);
    const vedic = getNakshatra(when);
    const template = Math.floor(rand() * 3);

    const pieces = {
        tarot: tarot.meaning,
        western,
        chinese: chinese.note,
        vedic: vedic.note
    };

    let segments;
    if (template === 1) {
        segments = [
            { kind: "tarot", text: pieces.tarot },
            { kind: "plain", text: " " },
            { kind: "western", text: pieces.western },
            { kind: "plain", text: " Meanwhile, " },
            { kind: "chinese", text: pieces.chinese.replace(/^\w/, c => c.toLowerCase()) },
            { kind: "plain", text: " " },
            { kind: "vedic", text: pieces.vedic }
        ];
    } else if (template === 2) {
        segments = [
            { kind: "tarot", text: pieces.tarot },
            { kind: "plain", text: " " },
            { kind: "chinese", text: pieces.chinese },
            { kind: "plain", text: " " },
            { kind: "western", text: pieces.western },
            { kind: "plain", text: " " },
            { kind: "vedic", text: pieces.vedic }
        ];
    } else {
        segments = [
            { kind: "tarot", text: pieces.tarot },
            { kind: "plain", text: " " },
            { kind: "western", text: pieces.western },
            { kind: "plain", text: " " },
            { kind: "chinese", text: pieces.chinese },
            { kind: "plain", text: " " },
            { kind: "vedic", text: pieces.vedic }
        ];
    }

    return {
        block,
        tarot,
        sun,
        chinese,
        vedic,
        template,
        segments,
        plainText: segments.map(s => s.text).join("")
    };
}

export const TAROT_COUNT = TAROT.length;
export const NAKSHATRA_COUNT = NAKSHATRAS.length;
