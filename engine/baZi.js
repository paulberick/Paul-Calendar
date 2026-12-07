//==========================================================
// BAZI — FOUR PILLARS
//
// Year turns at Li Chun (Sun at 315°), months at the 12 "jie"
// solar terms (every 30° from 315°), days at local midnight,
// hours every two hours from 23:00. A birth from 23:00 keeps
// its calendar day pillar; the hour stem follows the next day.
//==========================================================

import * as Astronomy from "astronomy-engine";

export const STEMS = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"];
export const BRANCHES = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"];
export const STEM_HANZI = "甲乙丙丁戊己庚辛壬癸";
export const BRANCH_HANZI = "子丑寅卯辰巳午未申酉戌亥";
export const ELEMENTS = ["Wood", "Fire", "Earth", "Metal", "Water"];

export const stemElement = stem => ELEMENTS[Math.floor(stem / 2)];

function pillar(stem, branch) {
    return {
        stem,
        branch,
        name: `${STEMS[stem]} ${BRANCHES[branch]}`,
        hanzi: STEM_HANZI[stem] + BRANCH_HANZI[branch],
        element: stemElement(stem)
    };
}

export function sunLongitude(date) {
    return Astronomy.SunPosition(new Astronomy.AstroTime(date)).elon;
}

// Sexagenary day index (0 = Jia Zi) for a civil date.
export function dayCycleIndex(year, month, day) {
    const jdn = Math.floor(Date.UTC(year, month - 1, day) / 864e5) + 2440588;
    return ((jdn + 49) % 60 + 60) % 60;
}

export function dayPillar(year, month, day) {
    const i = dayCycleIndex(year, month, day);
    return pillar(i % 10, i % 12);
}

// utcDate: the instant; local: wall-clock parts at the birthplace.
export function getFourPillars(utcDate, local, timeKnown = true) {
    const lon = sunLongitude(utcDate);

    let year = local.year;
    if (local.month <= 2 && lon >= 270 && lon < 315) year -= 1;
    const yStem = ((year - 4) % 10 + 10) % 10;
    const yBranch = ((year - 4) % 12 + 12) % 12;

    const mIdx = Math.floor((((lon - 315) % 360) + 360) % 360 / 30);
    const mStem = (((yStem % 5) * 2 + 2) + mIdx) % 10;
    const mBranch = (2 + mIdx) % 12;

    const day = dayPillar(local.year, local.month, local.day);

    let hour = null;
    if (timeKnown) {
        const hBranch = Math.floor(((local.hour + 1) % 24) / 2);
        const stemDay = local.hour >= 23 ? (day.stem + 1) % 10 : day.stem;
        hour = pillar(((stemDay % 5) * 2 + hBranch) % 10, hBranch);
    }

    return {
        year: pillar(yStem, yBranch),
        month: pillar(mStem, mBranch),
        day,
        hour,
        dayMaster: { stem: day.stem, name: STEMS[day.stem], element: day.element, yin: day.stem % 2 === 1 }
    };
}

// Five-phase relation of today's element to the day master.
// Returns: same | resource | output | wealth | power
export function elementRelation(master, today) {
    const m = ELEMENTS.indexOf(master);
    const t = ELEMENTS.indexOf(today);
    const d = (t - m + 5) % 5;
    return ["same", "output", "wealth", "power", "resource"][d];
}
