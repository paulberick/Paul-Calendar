//==========================================================
// WOO CARD
//
// Concealed until tapped. The first tap asks for birth details
// (kept on this device only); later taps reveal a personal
// reading. Each device draws its own random tarot card (50/50
// reversed) when the card is revealed; the draw, and the open
// state, last until 8 hours pass or local midnight, whichever
// comes first.
//==========================================================

import { TAROT_COUNT } from "../engine/wooReading.js";
import { buildPersonalReading } from "../engine/personalReading.js";
import { createDraw, isDrawActive } from "../engine/wooDraw.js";

const DRAW_KEY = "paulCalendar.wooDraw";
const PROFILE_KEY = "paulCalendar.wooProfile";
const CITY_URL = `${import.meta.env.BASE_URL}data/cities.tsv`;

const KIND_CLASS = {
    tarot: "wooPhrase wooPhrase--tarot",
    western: "wooPhrase wooPhrase--western",
    chinese: "wooPhrase wooPhrase--chinese",
    vedic: "wooPhrase wooPhrase--vedic"
};

let lastShownDraw = null;
let expiryTimer = null;
let bound = false;
let formOpen = false;

const $ = id => document.getElementById(id);

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}

function store(key, value) {
    try {
        if (value == null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        /* private mode, quota, etc. */
    }
}

function read(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function loadProfile() {
    try {
        const p = JSON.parse(read(PROFILE_KEY));
        if (p && p.v === 1 && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && p.city?.tz) return p;
    } catch {
        /* ignore */
    }
    return null;
}

function segmentsToHtml(segments) {
    return segments.map(seg => seg.kind === "plain"
        ? escapeHtml(seg.text)
        : `<span class="${KIND_CLASS[seg.kind] || "wooPhrase"}">${escapeHtml(seg.text)}</span>`
    ).join("");
}

function show(state, { animate = false } = {}) {
    const card = $("wooCard");
    const toggle = $("wooToggle");
    const panel = $("wooPanel");
    const form = $("wooForm");
    if (!card) return;
    card.classList.toggle("is-open", state === "open");
    toggle.hidden = state !== "closed";
    toggle.setAttribute("aria-expanded", state === "closed" ? "false" : "true");
    panel.hidden = state !== "open";
    form.hidden = state !== "form";
    formOpen = state === "form";
    const target = state === "open" ? panel : state === "form" ? form : null;
    if (target && animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        target.classList.remove("wooPanel--in");
        void target.offsetWidth;
        target.classList.add("wooPanel--in");
    }
}

function loadDraw() {
    try {
        return JSON.parse(read(DRAW_KEY));
    } catch {
        return null;
    }
}

function activeDraw(now = new Date()) {
    const draw = loadDraw();
    return isDrawActive(draw, now, TAROT_COUNT) ? draw : null;
}

// A tap on the closed card: keep the current draw if it is still
// valid, otherwise draw a new random card.
function revealDraw() {
    let draw = activeDraw();
    if (!draw) {
        draw = createDraw(new Date(), { cardCount: TAROT_COUNT });
        store(DRAW_KEY, JSON.stringify(draw));
    }
    return draw;
}

function scheduleExpiryCheck(draw) {
    clearTimeout(expiryTimer);
    const ms = draw.expiresAt - Date.now();
    if (ms > 0 && ms < 2 ** 31 - 1) {
        expiryTimer = setTimeout(() => syncCard(), ms + 250);
    }
}

function fillReading(draw, profile) {
    try {
        const r = buildPersonalReading(new Date(draw.drawnAt), profile, {
            index: draw.cardIndex,
            reversed: draw.reversed
        });
        $("wooTarotName").innerHTML =
            `${escapeHtml(r.tarot.name)}${r.tarot.reversed ? ` <span class="wooReversed">(Reversed)</span>` : ""}`;
        $("wooTarotGlyph")?.classList.toggle("is-reversed", r.tarot.reversed);
        $("wooPlacements").textContent = r.placements;
        $("wooText").innerHTML = segmentsToHtml(r.segments);
        const note = $("wooNote");
        note.hidden = r.timeKnown;
        note.textContent = r.timeKnown ? "" : "Birth time unknown — read at noon, without houses, ascendant, or hour pillar.";
        return true;
    } catch (err) {
        console.warn("Woo reading failed", err);
        $("wooText").textContent = "The stars are shy right now. Try editing your birth details.";
        return false;
    }
}

// Open if this device has a profile and an unexpired draw.
function syncCard() {
    if (formOpen || !$("wooCard")) return;
    const profile = loadProfile();
    const draw = profile ? activeDraw() : null;
    if (draw) {
        fillReading(draw, profile);
        scheduleExpiryCheck(draw);
    }
    const open = !!draw;
    const key = draw ? draw.drawnAt : null;
    if (key !== lastShownDraw || open !== $("wooCard").classList.contains("is-open")) {
        show(open ? "open" : "closed");
    }
    lastShownDraw = key;
}

//----------------------------------------------------------
// Birth form
//----------------------------------------------------------

function formHtml(p) {
    const today = new Date().toISOString().slice(0, 10);
    return `
<form class="wooFormInner" novalidate>
    <p class="wooFormIntro">Your reading is drawn from your own birth chart. These details stay on this device.</p>

    <label class="wooField">
        <span>Birth date</span>
        <input type="date" id="wooBirthDate" required min="1900-01-01" max="${today}" value="${escapeHtml(p?.date ?? "")}">
    </label>

    <label class="wooField">
        <span>Birth time</span>
        <input type="time" id="wooBirthTime" value="${escapeHtml(p?.time ?? "")}" ${p && !p.time ? "disabled" : ""}>
    </label>

    <label class="wooCheck">
        <input type="checkbox" id="wooTimeUnknown" ${p && !p.time ? "checked" : ""}>
        <span>I don't know my birth time</span>
    </label>

    <div class="wooField wooCityField">
        <label for="wooCity">Birth city</label>
        <input type="text" id="wooCity" autocomplete="off" spellcheck="false"
               role="combobox" aria-autocomplete="list" aria-expanded="false"
               aria-controls="wooCityList" placeholder="Start typing a city…"
               value="${escapeHtml(p ? [p.city.name, p.city.admin, p.city.country].filter(Boolean).join(", ") : "")}">
        <ul id="wooCityList" class="wooCityList" role="listbox" hidden></ul>
        <div class="wooCityStatus" id="wooCityStatus" aria-live="polite"></div>
        <div class="wooCredit">City data © GeoNames, CC BY 4.0 · Saved only on this device · <a href="privacy.html">Privacy</a></div>
    </div>

    <div class="wooFormActions">
        <button type="submit" class="wooSave" id="wooSave">Save &amp; reveal</button>
        <button type="button" class="wooLink" id="wooCancel">Cancel</button>
        ${p ? `<button type="button" class="wooLink wooForget" id="wooForget">Forget my details</button>` : ""}
    </div>
</form>`;
}

async function openForm() {
    const existing = loadProfile();
    const form = $("wooForm");
    form.innerHTML = formHtml(existing);
    show("form", { animate: true });

    let chosen = existing?.city ?? null;
    let results = [];
    let active = -1;
    let rows = null;

    const dateEl = $("wooBirthDate");
    const timeEl = $("wooBirthTime");
    const unknownEl = $("wooTimeUnknown");
    const cityEl = $("wooCity");
    const listEl = $("wooCityList");
    const statusEl = $("wooCityStatus");
    const saveEl = $("wooSave");

    const valid = () => dateEl.value && chosen && (unknownEl.checked || timeEl.value);
    const refresh = () => { saveEl.disabled = !valid(); };
    refresh();

    statusEl.textContent = "Loading city list…";
    const search = await import("./citySearch.js");
    search.loadCities(CITY_URL)
        .then(r => {
            rows = r;
            statusEl.textContent = "";
            if (document.activeElement === cityEl && cityEl.value) renderList();
        })
        .catch(() => { statusEl.textContent = "City list unavailable offline until the app has loaded once online."; });

    function renderList() {
        if (!rows) return;
        results = search.searchCities(rows, cityEl.value);
        active = results.length ? 0 : -1;
        listEl.innerHTML = results.map((c, i) => `
            <li role="option" id="wooCityOpt${i}" data-i="${i}" aria-selected="${i === active}"
                class="${i === active ? "is-active" : ""}">
                <span class="wooCityName">${escapeHtml(c.name)}</span>
                <span class="wooCityRegion">${escapeHtml([c.admin, c.country].filter(Boolean).join(", "))}</span>
            </li>`).join("");
        const open = results.length > 0;
        listEl.hidden = !open;
        cityEl.setAttribute("aria-expanded", String(open));
        cityEl.setAttribute("aria-activedescendant", open ? `wooCityOpt${active}` : "");
        if (!open && cityEl.value.trim().length >= 2) statusEl.textContent = "No matching city — try a nearby larger one.";
        else if (rows) statusEl.textContent = "";
    }

    function pick(i) {
        const c = results[i];
        if (!c) return;
        chosen = { name: c.name, admin: c.admin, cc: c.cc, country: c.country, lat: c.lat, lon: c.lon, tz: c.tz };
        cityEl.value = search.cityLabel(c);
        listEl.hidden = true;
        cityEl.setAttribute("aria-expanded", "false");
        statusEl.textContent = `Time zone: ${c.tz}`;
        refresh();
    }

    function setActive(i) {
        active = (i + results.length) % results.length;
        [...listEl.children].forEach((li, k) => {
            li.classList.toggle("is-active", k === active);
            li.setAttribute("aria-selected", String(k === active));
        });
        cityEl.setAttribute("aria-activedescendant", `wooCityOpt${active}`);
    }

    cityEl.addEventListener("input", () => { chosen = null; refresh(); renderList(); });
    cityEl.addEventListener("keydown", e => {
        if (listEl.hidden || !results.length) return;
        if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
        else if (e.key === "Enter") { e.preventDefault(); pick(active); }
        else if (e.key === "Escape") { listEl.hidden = true; }
    });
    listEl.addEventListener("mousedown", e => e.preventDefault());
    listEl.addEventListener("click", e => {
        const li = e.target.closest("li[data-i]");
        if (li) pick(Number(li.dataset.i));
    });

    unknownEl.addEventListener("change", () => {
        timeEl.disabled = unknownEl.checked;
        if (unknownEl.checked) timeEl.value = "";
        refresh();
    });
    dateEl.addEventListener("input", refresh);
    timeEl.addEventListener("input", refresh);

    $("wooCancel").addEventListener("click", () => {
        formOpen = false;
        show("closed");
        syncCard();
    });
    $("wooForget")?.addEventListener("click", () => {
        store(PROFILE_KEY, null);
        store(DRAW_KEY, null);
        formOpen = false;
        show("closed");
        syncCard();
    });

    form.querySelector("form").addEventListener("submit", e => {
        e.preventDefault();
        if (!valid()) {
            statusEl.textContent = chosen ? "Add your birth time, or tick “I don't know”." : "Choose your city from the list.";
            return;
        }
        const profile = {
            v: 1,
            date: dateEl.value,
            time: unknownEl.checked ? null : timeEl.value,
            city: chosen
        };
        store(PROFILE_KEY, JSON.stringify(profile));
        const draw = revealDraw();
        fillReading(draw, profile);
        lastShownDraw = draw.drawnAt;
        scheduleExpiryCheck(draw);
        show("open", { animate: true });
        $("wooPanel").focus({ preventScroll: true });
    });

    dateEl.focus({ preventScroll: true });
}

//----------------------------------------------------------
// Card
//----------------------------------------------------------

function bindOnce() {
    if (bound) return;
    $("wooToggle").addEventListener("click", () => {
        const profile = loadProfile();
        if (!profile) {
            openForm();
            return;
        }
        const draw = revealDraw();
        fillReading(draw, profile);
        lastShownDraw = draw.drawnAt;
        scheduleExpiryCheck(draw);
        show("open", { animate: true });
        $("wooPanel").focus({ preventScroll: true });
    });
    $("wooEdit").addEventListener("click", openForm);
    bound = true;
}

export function renderWooCard() {
    if (!$("wooCard") || !$("wooToggle")) return;
    bindOnce();
    syncCard();
}
