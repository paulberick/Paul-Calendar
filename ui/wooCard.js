//==========================================================
// WOO CARD
//
// Concealed until tapped. Reveal persists for the current
// America/New_York 8-hour tarot block via localStorage.
//==========================================================

import { buildWooReading } from "../engine/wooReading.js";

const STORAGE_KEY = "paulCalendar.wooRevealed";

const KIND_CLASS = {
    tarot: "wooPhrase wooPhrase--tarot",
    western: "wooPhrase wooPhrase--western",
    chinese: "wooPhrase wooPhrase--chinese",
    vedic: "wooPhrase wooPhrase--vedic"
};

let lastBlockKey = null;
let bound = false;

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function safeGet() {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

function safeSet(value) {
    try {
        localStorage.setItem(STORAGE_KEY, value);
    } catch {
        /* private mode, quota, etc. */
    }
}

function segmentsToHtml(segments) {
    return segments.map(seg => {
        if (seg.kind === "plain") return escapeHtml(seg.text);
        const cls = KIND_CLASS[seg.kind] || "wooPhrase";
        return `<span class="${cls}">${escapeHtml(seg.text)}</span>`;
    }).join("");
}

function els() {
    return {
        card: document.getElementById("wooCard"),
        toggle: document.getElementById("wooToggle"),
        panel: document.getElementById("wooPanel"),
        name: document.getElementById("wooTarotName"),
        text: document.getElementById("wooText")
    };
}

function setOpen(open, { animate } = { animate: false }) {
    const { card, toggle, panel } = els();
    if (!card || !toggle || !panel) return;

    card.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.hidden = open;
    panel.hidden = !open;

    if (open && animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        panel.classList.remove("wooPanel--in");
        void panel.offsetWidth;
        panel.classList.add("wooPanel--in");
        panel.focus({ preventScroll: true });
    } else {
        panel.classList.toggle("wooPanel--in", open);
    }
}

function bindOnce() {
    if (bound) return;
    const { toggle } = els();
    if (!toggle) return;
    toggle.addEventListener("click", () => {
        const key = toggle.dataset.blockKey;
        if (!key) return;
        safeSet(key);
        setOpen(true, { animate: true });
    });
    bound = true;
}

export function renderWooCard(date) {
    const { card, toggle, name, text } = els();
    if (!card || !toggle || !name || !text) return;

    bindOnce();

    const reading = buildWooReading(date);
    const key = reading.block.blockKey;

    name.textContent = reading.tarot.name;
    text.innerHTML = segmentsToHtml(reading.segments);
    toggle.dataset.blockKey = key;

    const shouldOpen = safeGet() === key;

    if (key !== lastBlockKey) {
        setOpen(shouldOpen, { animate: false });
        lastBlockKey = key;
        return;
    }

    // Same block: keep current open/closed state; refresh text only.
    const isOpen = card.classList.contains("is-open");
    if (shouldOpen && !isOpen) setOpen(true, { animate: false });
}
