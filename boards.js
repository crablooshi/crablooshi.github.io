/*
 * Flow - js/boards.js
 * Loaded on boards.html: saved data, rendering, events, drag and drop, keyboard and command menu. Needs js/shared.js first.
 * Original work written from scratch. No libraries or frameworks.
 */

const KEY = "flow.v1";
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const plus = n => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return iso(d)
};

const LAB = [
    ["Red", "#ff3b30"],
    ["Orange", "#ff9500"],
    ["Green", "#34c759"],
    ["Blue", "#0a84ff"],
    ["Purple", "#af52de"],
    ["Gray", "#8e8e93"]
];

const BG = [
    ["Sky", "#cfe3ff", "#e9dcfb", "#0b1d3a", "#2a1745"],
    ["Mint", "#d4f5e6", "#d8ecfb", "#0a2a22", "#10243d"],
    ["Sunset", "#ffe0cc", "#fbd4e6", "#3a1a10", "#3b1030"],
    ["Graphite", "#e5e5ea", "#f2f2f7", "#1c1c1e", "#2c2c2e"]
];

const TPL = {
    Kanban: ["To do", "Doing", "Done"],
    Project: ["Backlog", "This week", "In progress", "Review", "Shipped"],
    Weekly: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    Resources: ["Available", "Checked out", "Needs repair", "Retired"],
    Requests: ["Submitted", "In review", "Approved", "Completed"],
    Blank: []
};

let S = { boards: [], cur: null }, ui = { add: null, addList: false };
try {
    const r = localStorage.getItem(KEY);
    if (r) S = JSON.parse(r)
} catch (e) {}

const save = () => {
    try {
        localStorage.setItem(KEY, JSON.stringify(S))
    } catch (e) {}
};

const cur = () => S.boards.find(b => b.id === S.cur) || S.boards[0];
const find = id => {
    for (const l of cur().lists) {
        const i = l.cards.findIndex(c => c.id === id);
        if (i > -1) return { l, c: l.cards[i], i }
    }
};

const isDark = () => {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches
};

/** Shows a short message with an optional Undo button that restores a saved copy of the data. */
function toast(m, undo) {
    const t = $("#toast");
    t.innerHTML = esc(m) + (undo ? "<button>Undo</button>" : "");
    t.style.display = "flex";
    if (undo) t.querySelector("button").onclick = () => {
        S = JSON.parse(undo);
        save();
        render();
        t.style.display = "none"
    };
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.style.display = "none", 5000)
}

/** Runs a deletion, saves, and offers Undo. */
function del(fn, msg) {
    const b = JSON.stringify(S);
    fn();
    save();
    render();
    toast(msg, b)
}

/** Creates a board from a template and makes it the current board. */
function newBoard(name, tpl, bg = 0) {
    const b = {
        id: uid(),
        name: name || "Untitled",
        bg: +bg,
        lists: TPL[tpl].map(n => ({ id: uid(), name: n, wip: 0, cards: [] }))
    };
    S.boards.push(b);
    S.cur = b.id;
    if (tpl === "Kanban") {
        const L = b.lists;
        L[0].cards = [
            mk(
                "Welcome to Flow 👋",
                { d: "Drag cards between lists. Click a card to add labels, a due date and a checklist." }
            ),
            mk("Try the command menu", { d: "Press ⌘K (or Ctrl K) from anywhere.", lab: [3] })
        ];
        L[1].cards = [mk(
            "Plan the week",
            { due: plus(2), chk: [{ t: "List priorities", x: 1 }, { t: "Block focus time", x: 0 }] }
        )]
    }
    save();
    render()
}

/* ===== Boards and cards ===== */
const mk = (t, o = {}) => ({ id: uid(), t, d: "", lab: [], due: "", chk: [], ...o });

/* ===== Rendering ===== */
/** Redraws the board area from the saved data. It runs after every change. */
function render() {
    const root = document.documentElement;
    if (!S.boards.length) {
        $("#board").innerHTML = `<div class="empty"><h1>Plan anything.<br>Finish everything.</h1><p>Flow turns any project into a board of simple cards. No account—your boards stay on this device.</p><div class="tpl">${
            Object.keys(TPL).map(t => `<button class="btn${t === "Kanban" ? "" : " g"}" data-tpl="${t}">${t === "Kanban" ? "Start with Kanban" : t}</button>`).join("")
        }</div></div>`;
        $("#bs").innerHTML = "";
        document.body.style.background = "";
        return
    }
    const b = cur(), g = BG[b.bg] || BG[0], d = isDark();
    document.body.style.background = `linear-gradient(135deg,${d ? g[3] : g[1]},${d ? g[4] : g[2]}) fixed`;
    $("#bs").innerHTML = S.boards.map(x => `<option value="${x.id}"${x.id === b.id ? " selected" : ""}>${esc(x.name)}</option>`).join("");
    const fl = $("#fl"), fv = fl.value;
    fl.innerHTML = '<option value="">All labels</option>' + LAB.map((l, i) => `<option value="${i}">${l[0]}</option>`).join("");
    fl.value = fv;
    const q = $("#q").value.toLowerCase(), lf = fl.value, df = $("#fd").value, t = iso(), wk = plus(7);
    const ok = c => (!q || (c.t + c.d).toLowerCase().includes(q)) && (lf === "" || c.lab.includes(+lf)) && (!df || (df === "late" ? c.due && c.due < t : df === "week" ? c.due && c.due >= t && c.due <= wk : !c.due));
    $("#board").innerHTML = b.lists.map(l => `<section class="l" data-l="${l.id}"><div class="lh"><h2>${esc(l.name)}</h2><span class="n${l.wip && l.cards.length > l.wip ? " over" : ""}" title="${l.wip ? "Limit " + l.wip : ""}">${l.cards.length}${l.wip ? "/" + l.wip : ""}</span><button class="ib" data-lm="${l.id}" aria-label="Options for ${esc(l.name)}">•••</button></div>
<div class="cards" data-l="${l.id}">${
        l.cards.filter(ok).map(c => {
            const done = c.chk.filter(x => x.x).length, st = c.due ? (c.due < t ? "late" : c.due <= plus(2) ? "soon" : "") : "";
            return `<article class="c" draggable="true" tabindex="0" data-c="${c.id}" aria-label="${esc(c.t)}">${
                c.lab.length ? `<div class="lb">${
                    c.lab.map(i => `<i style="background:${LAB[i][1]}" title="${LAB[i][0]}"></i>`).join("")
                }</div>` : ""
            }<p>${esc(c.t)}</p>${
                c.due || c.chk.length || c.d ? `<div class="bd">${c.due ? `<span class="${st}">📅 ${c.due.slice(5)}</span>` : ""}${
                    c.chk.length ? `<span class="${done === c.chk.length ? "ok" : ""}">☑ ${done}/${c.chk.length}</span>` : ""
                }${c.d ? "<span>≡</span>" : ""}</div>` : ""
            }</article>`
        }).join("")
    }</div>
${
        ui.add === l.id ? `<form class="af" data-af="${l.id}"><textarea id="ai" rows="2" placeholder="Card title…" aria-label="Card title"></textarea><div class="row"><button class="btn">Add card</button><button type="button" class="btn g" data-x>Cancel</button></div></form>` : `<button class="addc" data-add="${l.id}">+ Add card</button>`
    }</section>`).join("") + `<div class="new">${
        ui.addList ? `<form class="af" data-afl><input id="ai" placeholder="List name…" aria-label="List name"><div class="row"><button class="btn">Add list</button><button type="button" class="btn g" data-x>Cancel</button></div></form>` : `<button class="btn g" data-addl>+ Add list</button>`
    }</div>`;
    $("#ai")?.focus()
}

const boardForm = () => form("New board", [
    { k: "name", l: "Name" },
    { k: "tpl", l: "Template", t: "select", o: Object.keys(TPL) },
    { k: "bg", l: "Background", t: "select", o: BG.map((b, i) => [i, b[0]]) }
], { tpl: "Kanban" }, o => {
    newBoard(o.name, o.tpl, o.bg)
});

const boardSet = () => {
    const b = cur();
    form("Board settings", [
        { k: "name", l: "Name" },
        { k: "bg", l: "Background", t: "select", o: BG.map((x, i) => [i, x[0]]) }
    ], b, o => {
        if (!o.name) return "Name can’t be empty.";
        b.name = o.name;
        b.bg = +o.bg;
        save();
        render()
    }, () => del(() => {
        S.boards = S.boards.filter(x => x.id !== b.id);
        S.cur = S.boards[0]?.id
    }, "Board deleted"))
};

function listSet(id) {
    const b = cur(), l = b.lists.find(x => x.id === id), n = b.lists.length;
    form("List options", [
        { k: "name", l: "Name" },
        { k: "wip", l: "Card limit (0 = none)", t: "number" },
        { k: "pos", l: "Position", t: "select", o: b.lists.map((_, i) => [i, String(i + 1)]) }
    ], { ...l, pos: b.lists.indexOf(l) }, o => {
        if (!o.name) return "Name can’t be empty.";
        l.name = o.name;
        l.wip = Math.max(0, +o.wip || 0);
        b.lists.splice(b.lists.indexOf(l), 1);
        b.lists.splice(+o.pos, 0, l);
        save();
        render()
    }, () => del(() => b.lists = b.lists.filter(x => x !== l), "List deleted"))
}

/* ===== Card dialog ===== */
/** Opens the card dialog. The dialog edits the card directly and saves as you type. */
function openCard(id) {
    const f = find(id);
    if (!f) return;
    const { c, l } = f, d = $("#dlg"), done = c.chk.filter(x => x.x).length;
    d.innerHTML = `<input class="big" id="ct" value="${esc(c.t)}" aria-label="Title"><label for="cd">Description</label><textarea id="cd" placeholder="Add more detail…">${esc(c.d)}</textarea>
<label>Labels</label><div class="chips">${
        LAB.map((x, i) => `<button class="chip" style="--cc:${x[1]}" aria-pressed="${c.lab.includes(i)}" data-lab="${i}">${x[0]}</button>`).join("")
    }</div>
<label for="cdue">Due date</label><div class="row"><input type="date" id="cdue" value="${c.due}" style="flex:1"><button class="btn g" data-clr>Clear</button></div>
<label>Checklist ${c.chk.length ? `· ${done}/${c.chk.length}` : ""}</label>${
        c.chk.length ? `<div class="bw"><i style="width:${done / c.chk.length * 100}%"></i></div>` : ""
    }
${
        c.chk.map((x, i) => `<div class="ck${x.x ? " x" : ""}"><input type="checkbox" data-ck="${i}"${x.x ? " checked" : ""} aria-label="${esc(x.t)}"><span>${esc(x.t)}</span><button class="ib" data-rm="${i}" aria-label="Remove">✕</button></div>`).join("")
    }
<div class="row" style="margin-top:6px"><input id="cnew" placeholder="Add an item" style="flex:1" aria-label="New checklist item"><button class="btn g" data-addck>Add</button></div>
<label for="cl">Move to list</label><select id="cl">${
        cur().lists.map(x => `<option value="${x.id}"${x === l ? " selected" : ""}>${esc(x.name)}</option>`).join("")
    }</select>
<div class="row" style="margin-top:20px"><button class="btn d" data-del>Delete</button><button class="btn g" data-dup>Duplicate</button><span class="sp"></span><button class="btn" data-close>Done</button></div>`;
    d.dataset.card = id;
    if (!d.open) d.showModal();
    if (!d.dataset.f) {}
}

$("#dlg").addEventListener("close", () => {
    delete $("#dlg").dataset.card;
    save();
    render()
});

$("#dlg").addEventListener("input", e => {
    const id = $("#dlg").dataset.card, f = id && find(id);
    if (!f) return;
    if (e.target.id === "ct") f.c.t = e.target.value || "Untitled";
    if (e.target.id === "cd") f.c.d = e.target.value;
    if (e.target.id === "cdue") f.c.due = e.target.value;
    save()
});

$("#dlg").addEventListener("change", e => {
    const id = $("#dlg").dataset.card, f = id && find(id);
    if (!f) return;
    if (e.target.id === "cl") {
        const to = cur().lists.find(x => x.id === e.target.value);
        f.l.cards.splice(f.i, 1);
        to.cards.push(f.c);
        save()
    }
    if (e.target.dataset.ck !== undefined) {
        f.c.chk[+e.target.dataset.ck].x = e.target.checked ? 1 : 0;
        save();
        openCard(id)
    }
});

$("#dlg").addEventListener("click", e => {
    const id = $("#dlg").dataset.card, f = id && find(id), t = e.target.closest("button");
    if (!f || !t) return;
    const d = t.dataset, c = f.c;
    if (d.lab !== undefined) {
        const i = +d.lab;
        c.lab = c.lab.includes(i) ? c.lab.filter(x => x !== i) : [...c.lab, i].sort();
        save();
        openCard(id)
    } else if (d.clr !== undefined) {
        c.due = "";
        save();
        openCard(id)
    } else if (d.rm !== undefined) {
        c.chk.splice(+d.rm, 1);
        save();
        openCard(id)
    } else if (d.addck !== undefined) addCk(id);
    else if (d.close !== undefined) $("#dlg").close();
    else if (d.dup !== undefined) {
        f.l.cards.splice(f.i + 1, 0, { ...JSON.parse(JSON.stringify(c)), id: uid(), t: c.t + " copy" });
        $("#dlg").close();
        toast("Card duplicated")
    } else if (d.del !== undefined) {
        $("#dlg").close();
        del(() => f.l.cards.splice(f.i, 1), "Card deleted")
    }
});

$("#dlg").addEventListener("keydown", e => {
    if (e.target.id === "cnew" && e.key === "Enter") {
        e.preventDefault();
        addCk($("#dlg").dataset.card)
    }
});

/** Adds a checklist item to a card. */
function addCk(id) {
    const v = $("#cnew").value.trim(), f = find(id);
    if (!v || !f) return;
    f.c.chk.push({ t: v, x: 0 });
    save();
    openCard(id);
    $("#cnew").focus()
}

/* ===== Board events ===== */
$("#board").addEventListener("click", e => {
    const t = e.target.closest("[data-c],[data-add],[data-lm],[data-addl],[data-x],[data-tpl]");
    if (!t) return;
    const d = t.dataset;
    if (d.tpl) newBoard(d.tpl === "Blank" ? "My board" : d.tpl, d.tpl);
    else if (d.c) openCard(d.c);
    else if (d.add) {
        ui.add = d.add;
        ui.addList = false;
        render()
    } else if (d.lm) listSet(d.lm);
    else if (d.addl !== undefined) {
        ui.addList = true;
        ui.add = null;
        render()
    } else {
        ui.add = null;
        ui.addList = false;
        render()
    }
});

$("#board").addEventListener("keydown", e => {
    const c = e.target.closest?.("[data-c]");
    if (c && e.key === "Enter" && e.target === c) {
        e.preventDefault();
        openCard(c.dataset.c)
    }
    if (c && e.target === c && e.altKey && e.key.startsWith("Arrow")) {
        e.preventDefault();
        moveKey(c.dataset.c, e.key)
    }
    if (e.key === "Escape" && (ui.add || ui.addList)) {
        ui.add = null;
        ui.addList = false;
        render()
    }
    if (e.target.id === "ai" && e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.target.form.requestSubmit()
    }
});

$("#board").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, v = $("#ai").value.trim();
    if (f.dataset.afl !== undefined) {
        if (v) cur().lists.push({ id: uid(), name: v, wip: 0, cards: [] });
        save();
        render();
        return
    }
    if (!v) {
        ui.add = null;
        render();
        return
    }
    const l = cur().lists.find(x => x.id === f.dataset.af);
    l.cards.push(mk(v));
    save();
    render()
});

/* ===== Drag and drop ===== */
let drag = null;
$("#board").addEventListener("dragstart", e => {
    const c = e.target.closest?.("[data-c]");
    if (!c) return;
    drag = { id: c.dataset.c };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", drag.id);
    setTimeout(() => c.classList.add("drag"), 0)
});

$("#board").addEventListener("dragover", e => {
    if (!drag) return;
    const z = e.target.closest(".l");
    if (!z) return;
    e.preventDefault();
    const box = $(".cards", z), cs = [...box.querySelectorAll("[data-c]:not(.drag)")];
    let idx = cs.findIndex(c => {
        const r = c.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2
    });
    if (idx < 0) idx = cs.length;
    drag.to = z.dataset.l;
    drag.idx = idx;
    drag.ref = cs[idx]?.dataset.c;
    document.querySelectorAll(".ins,.end").forEach(x => x.classList.remove("ins", "end"));
    cs[idx] ? cs[idx].classList.add("ins") : box.classList.add("end")
});

$("#board").addEventListener("drop", e => {
    if (!drag || !drag.to) return;
    e.preventDefault();
    const f = find(drag.id), to = cur().lists.find(l => l.id === drag.to);
    if (f && to) {
        f.l.cards.splice(f.i, 1);
        const at = drag.ref ? to.cards.findIndex(c => c.id === drag.ref) : to.cards.length;
        to.cards.splice(at, 0, f.c);
        save()
    }
    drag = null;
    render()
});

$("#board").addEventListener("dragend", () => {
    drag = null;
    render()
});

/* ===== Header ===== */
$("#bs").onchange = e => {
    S.cur = e.target.value;
    save();
    render()
};

$("#bo").onclick = () => S.boards.length && boardSet();
["#q", "#fl", "#fd"].forEach(s => $(s).addEventListener("input", render));
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", render);
const dl = (n, t, m) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([t], { type: m }));
    a.download = n;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 999)
};

const csv = r => r.map(x => x.map(c => '"' + String(c ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
$("#imp").onchange = e => {
    const f = e.target.files[0];
    f && f.text().then(t => {
        try {
            const o = JSON.parse(t);
            if (!Array.isArray(o.boards)) throw 0;
            S = o;
            save();
            render();
            toast("Backup restored")
        } catch (x) {
            toast("That file isn’t a valid backup")
        }
    });
    e.target.value = ""
};

const theme = t => {
    t ? document.documentElement.dataset.theme = t : delete document.documentElement.dataset.theme;
    render()
};

/* ===== Command palette ===== */
const firstList = () => {
    const l = cur()?.lists[0];
    if (l) {
        ui.add = l.id;
        ui.addList = false;
        render()
    } else toast("Add a list first")
};

/** Builds the list of command menu actions, including boards and cards. */
const cmds = () => {
    const A = [
        ["Accessibility settings", prefForm],
        ["Go to Home", () => location.href = "index.html"],
        ["Go to Boards", () => location.href = "boards.html"],
        ["Go to Guide", () => location.href = "guide.html"],
        ["Go to Sources", () => location.href = "sources.html"],
        ["New card", firstList],
        [
            "New list",
            () => {
                ui.addList = true;
                ui.add = null;
                render()
            }
        ],
        ["New board", boardForm],
        ["Board settings", () => S.boards.length && boardSet()],
        [
            "Clear all filters",
            () => {
                $("#q").value = "";
                $("#fl").value = "";
                $("#fd").value = "";
                render()
            }
        ],
        [
            "Export backup (JSON)",
            () => dl("flow-backup.json", JSON.stringify(S, null, 2), "application/json")
        ],
        [
            "Export board as CSV",
            () => {
                const b = cur();
                dl(
                    b.name + ".csv",
                    csv([
                        ["List", "Card", "Due", "Labels", "Checklist done", "Checklist total"],
                        ...b.lists.flatMap(l => l.cards.map(c => [
                            l.name,
                            c.t,
                            c.due,
                            c.lab.map(i => LAB[i][0]).join(" "),
                            c.chk.filter(x => x.x).length,
                            c.chk.length
                        ]))
                    ]),
                    "text/csv"
                )
            }
        ],
        ["Import backup…", () => $("#imp").click()],
        ["Theme: Light", () => theme("light")],
        ["Theme: Dark", () => theme("dark")],
        ["Theme: Auto", () => theme("")],
        [
            "Erase everything",
            () => del(() => {
                S = { boards: [], cur: null }
            }, "All data erased")
        ]
    ];
    if (S.boards.length) {
        const b = cur();
        A.push([
            "Archive & clear last list",
            () => {
                const l = b.lists[b.lists.length - 1];
                if (l && l.cards.length) del(() => l.cards = [], "List cleared")
            }
        ]);
        S.boards.forEach(x => A.push([
            "Board: " + x.name,
            () => {
                S.cur = x.id;
                save();
                render()
            }
        ]));
        b.lists.forEach(l => l.cards.forEach(c => A.push(["Card: " + c.t + "  ·  " + l.name, () => openCard(c.id)])))
    }
    return A
};

let pi = 0, pv = [];
/** Filters and draws the command menu list. */
function pal() {
    const q = $("#pq").value.toLowerCase();
    pv = cmds().filter(c => c[0].toLowerCase().includes(q)).slice(0, 40);
    pi = Math.min(pi, Math.max(0, pv.length - 1));
    $("#pl").innerHTML = pv.map((c, i) => `<li role="option" aria-selected="${i === pi}" data-i="${i}">${esc(c[0])}</li>`).join("") || "<li>No match</li>"
}

const openPal = () => {
    $("#pq").value = "";
    pi = 0;
    $("#pal").showModal();
    pal()
};

const run = i => {
    const c = pv[i];
    if (c) {
        $("#pal").close();
        setTimeout(c[1], 40)
    }
};

$("#kb").onclick = openPal;
$("#pq").oninput = () => {
    pi = 0;
    pal()
};

$("#pl").onclick = e => {
    const l = e.target.closest("li[data-i]");
    l && run(+l.dataset.i)
};

$("#pq").onkeydown = e => {
    if (e.key === "ArrowDown") {
        pi = Math.min(pi + 1, pv.length - 1);
        pal();
        e.preventDefault()
    } else if (e.key === "ArrowUp") {
        pi = Math.max(pi - 1, 0);
        pal();
        e.preventDefault()
    } else if (e.key === "Enter") run(pi)
};

document.addEventListener("keydown", e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName), open = document.querySelector("dialog[open]");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open?.id === "pal" ? $("#pal").close() : openPal();
        return
    }
    if (typing || open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "n") {
        e.preventDefault();
        firstList()
    }
    if (e.key === "l") {
        e.preventDefault();
        ui.addList = true;
        render()
    }
    if (e.key === "/") {
        e.preventDefault();
        $("#q").focus()
    }
});

/* ===== Keyboard card moves ===== */
/** Moves a card with Alt + arrow keys and announces the result to screen readers. */
function moveKey(id, k) {
    const f = find(id), L = cur().lists, li = L.indexOf(f.l);
    let to = f.l, at = f.i;
    if (k === "ArrowUp") at = Math.max(0, f.i - 1);
    else if (k === "ArrowDown") at = Math.min(f.l.cards.length - 1, f.i + 1);
    else {
        to = L[li + (k === "ArrowLeft" ? -1 : 1)];
        if (!to) return;
        at = Math.min(f.i, to.cards.length)
    }
    f.l.cards.splice(f.i, 1);
    to.cards.splice(at, 0, f.c);
    save();
    render();
    $(`[data-c="${id}"]`)?.focus();
    $("#live").textContent = `Moved ${f.c.t} to ${to.name}, position ${at + 1} of ${to.cards.length}.`;
}

render();
