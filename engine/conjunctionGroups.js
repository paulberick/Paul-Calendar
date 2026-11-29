//==========================================================
// CONJUNCTION GATHERINGS
//
// Same-night conjunctions that share a body are one gathering.
// A Triple/Quad already in the data drops the pair events it
// covers. If only pairs overlap, they are merged into one card.
//==========================================================

const KNOWN_BODIES = [
    "Sun", "Moon", "Mercury", "Venus",
    "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"
];

export function extractBodies(title) {
    const found = [];
    for (const body of KNOWN_BODIES) {
        if (new RegExp(`\\b${body}\\b`, "i").test(String(title ?? ""))) {
            found.push(body);
        }
    }
    return found;
}

export function isConjunction(event) {
    if (!event) return false;
    if (event.type === "conjunction") return true;
    const title = String(event.title ?? "");
    return extractBodies(title).length >= 2 ||
        /\bmeets\b|\+|\bwith\b|^(Triple|Quad|Quint|Sext)\b/i.test(title);
}

function eventDay(event) {
    const raw = event?.date;
    if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return raw;
    }
    if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}T/.test(raw)) {
        return raw.slice(0, 10);
    }
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
        const y = raw.getFullYear();
        const m = String(raw.getMonth() + 1).padStart(2, "0");
        const d = String(raw.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }
    return String(raw ?? "");
}

function sortedBodies(bodies) {
    return [...new Set(bodies)].sort((a, b) => a.localeCompare(b));
}

export function formatGatheringTitle(bodies) {
    const list = sortedBodies(bodies);
    if (list.length <= 1) return list[0] ?? "";
    if (list.length === 2) {
        if (list.includes("Moon")) {
            return `Moon meets ${list.find(b => b !== "Moon")}`;
        }
        return `${list[0]} meets ${list[1]}`;
    }
    const prefix =
        list.length === 3 ? "Triple" :
        list.length === 4 ? "Quad" :
        list.length === 5 ? "Quint" :
        "Gathering";
    return `${prefix}: ${list.join(" + ")}`;
}

function sameBodies(a, b) {
    const left = sortedBodies(a).join("|");
    const right = sortedBodies(b).join("|");
    return left === right && left.length > 0;
}

function gatheringCard(group) {
    const bodies = sortedBodies(group.bodies);
    // Peak: the member with the most bodies (the Triple/Quad, if any).
    const peak = group.events.slice().sort((a, b) => {
        const diff = extractBodies(b.title).length - extractBodies(a.title).length;
        if (diff !== 0) return diff;
        return String(a.date).localeCompare(String(b.date));
    })[0];

    const date = eventDay(peak) || eventDay(group.events[0]);

    if (bodies.length <= 2) {
        return { ...peak, date };
    }

    const existing = group.events.find(event =>
        sameBodies(extractBodies(event.title), bodies)
    );

    if (existing) {
        return { ...existing, date };
    }

    return {
        icon: "✨",
        title: formatGatheringTitle(bodies),
        date,
        type: "conjunction",
        windowDays: peak.windowDays,
        visibleFromHome: peak.visibleFromHome
    };
}

/**
 * Collapse same-night conjunctions that share a body into one card
 * each. Non-conjunction events are passed through unchanged.
 */
export function consolidateConjunctions(events) {
    const list = Array.isArray(events) ? events : [];
    const others = [];
    const byDay = new Map();

    for (const event of list) {
        if (!isConjunction(event)) {
            others.push(event);
            continue;
        }
        const day = eventDay(event);
        if (!byDay.has(day)) byDay.set(day, []);
        byDay.get(day).push(event);
    }

    const gatherings = [];

    for (const evts of byDay.values()) {
        const groups = [];

        for (const event of evts) {
            const bodies = extractBodies(event.title);
            if (bodies.length === 0) {
                gatherings.push(event);
                continue;
            }

            const touching = groups.filter(group =>
                bodies.some(body => group.bodies.has(body))
            );

            if (touching.length === 0) {
                groups.push({
                    bodies: new Set(bodies),
                    events: [event]
                });
                continue;
            }

            const merged = touching[0];
            for (const group of touching.slice(1)) {
                for (const body of group.bodies) merged.bodies.add(body);
                merged.events.push(...group.events);
                groups.splice(groups.indexOf(group), 1);
            }
            for (const body of bodies) merged.bodies.add(body);
            merged.events.push(event);
        }

        for (const group of groups) {
            gatherings.push(gatheringCard(group));
        }
    }

    return [...others, ...gatherings];
}
