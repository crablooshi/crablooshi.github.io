/*
 * Flow - js/shared.js
 * Loaded on every page: helpers, the dialog builder and accessibility settings.
 * Original work written from scratch. No libraries or frameworks.
 */

const $ = (s, e = document) => e.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ===== Generic form ===== */
/** Builds and opens a dialog from a field list: form(title, fields, values, onSave, onDelete). */
function form(title, fields, v, onSave, onDel) {
    const d = $("#dlg");
    d.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2>${
        fields.map(f => `<label for="f_${f.k}">${f.l}</label>` + (f.t === "select" ? `<select id="f_${f.k}">${
            f.o.map(o => {
                const [a, b] = Array.isArray(o) ? o : [o, o];
                return `<option value="${esc(a)}"${a == v[f.k] ? " selected" : ""}>${esc(b)}</option>`
            }).join("")
        }</select>` : `<input id="f_${f.k}" type="${f.t || "text"}" value="${esc(v[f.k])}">`)).join("")
    }<div class="err" id="ferr" role="alert"></div><div class="row" style="margin-top:16px"><button type="button" class="btn g" id="fc">Cancel</button>${
        onDel ? '<button type="button" class="btn d" id="fdl">Delete</button>' : ""
    }<span class="sp"></span><button class="btn">Save</button></div></form>`;
    $("#fc").onclick = () => d.close();
    if (onDel) $("#fdl").onclick = () => {
        d.close();
        onDel()
    };
    $("form", d).onsubmit = e => {
        e.preventDefault();
        const o = {};
        fields.forEach(f => o[f.k] = $("#f_" + f.k).value.trim());
        const er = onSave(o);
        if (er) $("#ferr").textContent = er;
        else d.close()
    };
    d.showModal();
    $("#f_" + fields[0].k).focus()
}

/* ===== Accessibility preferences ===== */
let P = { fs: "100", hc: "", mo: "" };
try {
    P = { ...P, ...JSON.parse(localStorage.getItem("flow.prefs")) }
} catch (e) {}

/** Applies text size, contrast and motion settings to the page and saves them. */
function applyPrefs() {
    const r = document.documentElement;
    r.style.setProperty("--fs", P.fs + "%");
    P.hc ? r.dataset.contrast = "high" : delete r.dataset.contrast;
    P.mo ? r.dataset.motion = "off" : delete r.dataset.motion;
    try {
        localStorage.setItem("flow.prefs", JSON.stringify(P))
    } catch (e) {}
}

const prefForm = () => form("Accessibility", [
    {
        k: "fs",
        l: "Text size",
        t: "select",
        o: [["100", "Default"], ["115", "Large"], ["130", "Larger"]]
    },
    { k: "hc", l: "Contrast", t: "select", o: [["", "Standard"], ["1", "High"]] },
    { k: "mo", l: "Motion", t: "select", o: [["", "Full"], ["1", "Reduced"]] }
], P, o => {
    P = o;
    applyPrefs()
});

$("#aa").onclick = prefForm;
applyPrefs();
