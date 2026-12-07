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
// Tarot — 78 cards, one-line upright and reversed meanings
//----------------------------------------------------------

const TAROT = [
    ["The Fool", "A fresh step, taken lightly.",
        "A leap held back by hesitation; look before stepping."],
    ["The Magician", "The tools are already in your hands.",
        "Scattered energy; gather your tools before you act."],
    ["The High Priestess", "Listen for what is not yet said.",
        "A quiet knowing is being ignored; soften the noise."],
    ["The Empress", "Let something grow without forcing it.",
        "Care for yourself before tending everything else."],
    ["The Emperor", "A steady structure will help.",
        "Control held too tightly can turn brittle."],
    ["The Hierophant", "Old wisdom still has a door open.",
        "Question the rule that no longer fits you kindly."],
    ["The Lovers", "Choose what you can stand beside.",
        "A choice is pulled two ways; listen to your values."],
    ["The Chariot", "Direction matters more than speed.",
        "Momentum without direction; pause and re-aim."],
    ["Strength", "Soft courage will go farther today.",
        "Self-doubt is louder than it deserves to be."],
    ["The Hermit", "A little solitude will clear the glass.",
        "Solitude tipping into withdrawal; let someone in."],
    ["Wheel of Fortune", "The turn is already underway.",
        "Resisting a turn that is already happening."],
    ["Justice", "Balance the scale before you step.",
        "An imbalance you have been avoiding wants attention."],
    ["The Hanged Man", "Pause; the view is better from here.",
        "Stalling in the pause; it may be time to move."],
    ["Death", "Let an old skin fall away kindly.",
        "Holding on to what has already ended."],
    ["Temperance", "Mix the day in gentle proportions.",
        "Pulled too far one way; restore the middle."],
    ["The Devil", "Notice what binds you, then loosen it.",
        "Seeing the chain clearly is the first loosening."],
    ["The Tower", "Something false may need to fall.",
        "A shake-up delayed; small changes now prevent a jolt."],
    ["The Star", "A quiet hope is enough to steer by.",
        "Hope dimmed for a moment; it is still there."],
    ["The Moon", "Trust the path you can only half see.",
        "Confusion is lifting; name what you feel."],
    ["The Sun", "Warmth returns when you let it in.",
        "Joy is present but harder to notice today."],
    ["Judgement", "A clear call is waiting for an answer.",
        "Ignoring a call that keeps returning."],
    ["The World", "A circle wants to close, kindly.",
        "A circle nearly closed; one loose thread remains."],
    ["Ace of Wands", "A spark wants a little air.",
        "A spark that fizzles; find what feeds it."],
    ["Two of Wands", "Look farther than the near plan.",
        "Hesitating between the safe plan and the wider one."],
    ["Three of Wands", "What you sent out is beginning to answer.",
        "Waiting on results; patience is part of the voyage."],
    ["Four of Wands", "Mark a small arrival with thanks.",
        "A celebration postponed; make a small one anyway."],
    ["Five of Wands", "Friction can sharpen, not just bruise.",
        "Scattered conflict; choose which battles matter."],
    ["Six of Wands", "Take the quiet win without apology.",
        "Recognition withheld; give it to yourself."],
    ["Seven of Wands", "Hold your ground with a calm spine.",
        "Feeling overwhelmed by challengers; ask for help."],
    ["Eight of Wands", "Let the message travel quickly.",
        "Delays in the message; slow news is still news."],
    ["Nine of Wands", "You are closer than the tiredness says.",
        "Guarded and weary; let your defenses rest."],
    ["Ten of Wands", "Set one burden down before noon.",
        "Carrying too much; ask what can be shared."],
    ["Page of Wands", "Follow the idea that feels alive.",
        "An idea without a spark yet; explore gently."],
    ["Knight of Wands", "Move, but leave room to turn.",
        "Rushing ahead; check where you are going."],
    ["Queen of Wands", "Warm confidence is a gift you can offer.",
        "Confidence wavering; remember your warmth."],
    ["King of Wands", "Lead with vision, not volume.",
        "Pushing your vision; invite others along."],
    ["Ace of Cups", "A feeling wants a gentle yes.",
        "Emotions held back; let the feeling surface."],
    ["Two of Cups", "Meet someone halfway, honestly.",
        "A connection out of balance; speak honestly."],
    ["Three of Cups", "Share the table; joy likes company.",
        "Overindulgence; notice what truly fills you."],
    ["Four of Cups", "Look again — the offer may be quieter.",
        "Missing an offer because it is familiar."],
    ["Five of Cups", "Grief is real; so is what remains.",
        "Beginning to turn toward what remains."],
    ["Six of Cups", "A kind memory can still nourish you.",
        "Stuck in the past; bring its kindness forward."],
    ["Seven of Cups", "Choose one dream and give it a body.",
        "Too many options; wait for one to feel real."],
    ["Eight of Cups", "It is all right to walk toward quieter water.",
        "Hesitating to leave; the quieter water is calling."],
    ["Nine of Cups", "Let a simple wish be enough.",
        "Wishes met, yet something still feels missing."],
    ["Ten of Cups", "Belonging is built in small kindnesses.",
        "Harmony strained at home; small kindnesses mend it."],
    ["Page of Cups", "A tender surprise is at the door.",
        "A tender feeling hidden; let it be seen."],
    ["Knight of Cups", "Lead with the heart, and stay sincere.",
        "Moodiness clouding a sincere heart."],
    ["Queen of Cups", "Feel deeply, and keep a still center.",
        "Emotions overflowing; find a gentle outlet."],
    ["King of Cups", "Steady the waters for yourself and others.",
        "Feelings held in too tightly; let them settle."],
    ["Ace of Swords", "A clean truth wants naming.",
        "Clarity clouded; wait for the fog to thin."],
    ["Two of Swords", "You can wait, but not forever, for clarity.",
        "Indecision dragging on; choose with care."],
    ["Three of Swords", "Let the ache be honest, then breathe.",
        "Heartache easing; healing has begun."],
    ["Four of Swords", "Rest is a form of wisdom today.",
        "Restlessness; true rest is overdue."],
    ["Five of Swords", "Winning is not worth every cost.",
        "Conflict left unresolved; seek peace over pride."],
    ["Six of Swords", "The crossing is quiet, and it helps.",
        "A crossing delayed; the far shore still waits."],
    ["Seven of Swords", "Be careful what you carry in secret.",
        "A secret weighing on you; consider setting it down."],
    ["Eight of Swords", "The bind is looser than it looks.",
        "Breaking free of self-imposed limits."],
    ["Nine of Swords", "The night worry is larger than the day.",
        "Night worries softening as morning nears."],
    ["Ten of Swords", "This ending is already on the ground.",
        "Recovery after an ending; the worst has passed."],
    ["Page of Swords", "Ask the sharp question, gently.",
        "Curiosity turning restless; slow your questions."],
    ["Knight of Swords", "Swift thought — leave room for kindness.",
        "Hasty words; let them land gently."],
    ["Queen of Swords", "Clear seeing is a kindness of its own.",
        "Cool detachment; let warmth back in."],
    ["King of Swords", "Let reason serve what is fair.",
        "Reason used too sharply; soften the edge."],
    ["Ace of Pentacles", "A seed of the practical is in your palm.",
        "A missed chance; another seed is coming."],
    ["Two of Pentacles", "Keep the rhythm; both sides can move.",
        "Juggling too much; set one ball down."],
    ["Three of Pentacles", "Good work likes a second pair of eyes.",
        "Working alone when help would lighten it."],
    ["Four of Pentacles", "Hold on, but not so tight it cannot breathe.",
        "Gripping security too tightly; loosen your hold."],
    ["Five of Pentacles", "Help is nearer than the cold suggests.",
        "Feeling left out in the cold; reach out."],
    ["Six of Pentacles", "Give or receive — both keep the circle.",
        "Giving or taking without balance; find fairness."],
    ["Seven of Pentacles", "Patience is part of the harvest.",
        "Impatience with slow growth; trust the season."],
    ["Eight of Pentacles", "The craft itself is the quiet reward.",
        "Going through the motions; bring care to the craft."],
    ["Nine of Pentacles", "Enjoy what you have tended.",
        "Comfort turning to isolation; share what you have."],
    ["Ten of Pentacles", "Think in seasons longer than this week.",
        "Family or finances strained; tend the roots."],
    ["Page of Pentacles", "Study the small, useful thing.",
        "Plans stalling; start with the smallest step."],
    ["Knight of Pentacles", "Slow and faithful still arrives.",
        "Stuck in routine; a gentle change refreshes."],
    ["Queen of Pentacles", "Make the ordinary feel cared for.",
        "Neglecting your own needs while caring for all."],
    ["King of Pentacles", "Build something that can last.",
        "Holding wealth or control too tightly."],
];

// Legacy seeded pick (kept for the original Woo tests).
export function pickTarot(date, rand = seededRandom(getTarotBlock(date).blockKey)) {
    const index = Math.floor(rand() * TAROT.length) % TAROT.length;
    return tarotCard(index, false);
}

export function tarotCard(index, reversed = false) {
    const [name, upright, rev] = TAROT[index];
    return { index, name, reversed: !!reversed, meaning: reversed ? rev : upright };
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
