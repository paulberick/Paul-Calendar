//==========================================================
// CITY SEARCH
//
// Lazy-loaded with the birth form. Fetches the bundled GeoNames
// list (public/data/cities.tsv) once and searches it offline.
//==========================================================

let loading = null;

const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function loadCities(url) {
    if (!loading) {
        loading = fetch(url)
            .then(r => {
                if (!r.ok) throw new Error(`city list ${r.status}`);
                return r.text();
            })
            .then(parseCities)
            .catch(err => {
                loading = null;
                throw err;
            });
    }
    return loading;
}

export function parseCities(text) {
    const lines = text.split("\n");
    const zones = lines[0].split("\t").slice(1);
    const countries = {};
    for (const pair of lines[1].split("\t").slice(1)) {
        const i = pair.indexOf("=");
        countries[pair.slice(0, i)] = pair.slice(i + 1);
    }
    const rows = [];
    for (let i = 2; i < lines.length; i++) {
        const f = lines[i].split("\t");
        if (f.length < 7) continue;
        const country = countries[f[3]] || f[3];
        rows.push({
            name: f[0],
            admin: f[2],
            cc: f[3],
            country,
            lat: Number(f[4]),
            lon: Number(f[5]),
            tz: zones[Number(f[6])],
            key: fold(f[0]),
            alt: f[1] ? fold(f[1]) : "",
            region: fold(`${f[2]} ${country} ${f[3]} ${f[7] || ""}`)
        });
    }
    return rows;
}

// "columbus", "columbus, oh", "sao paulo", "paris fr"
export function searchCities(rows, query, limit = 8) {
    const q = fold(query.trim());
    if (q.length < 2) return [];
    const [namePart, regionPart = ""] = q.includes(",")
        ? q.split(",").map(s => s.trim())
        : [q, ""];
    const regionOk = c => !regionPart || c.region.split(" ").some(w => w.startsWith(regionPart)) || c.region.startsWith(regionPart);
    const prefix = [];
    const inner = [];
    for (const c of rows) {
        if (prefix.length >= limit) break;
        if (c.key.startsWith(namePart) || c.alt.startsWith(namePart)) {
            if (regionOk(c)) prefix.push(c);
        } else if (inner.length < limit && (c.key.includes(` ${namePart}`) || c.key.includes(`-${namePart}`))) {
            if (regionOk(c)) inner.push(c);
        }
    }
    return prefix.concat(inner).slice(0, limit);
}

export const cityLabel = c => [c.name, c.admin, c.country].filter(Boolean).join(", ");
