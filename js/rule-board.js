/* Rule board · personal life rules, personal penance, and mistakes turned into lessons.
   Saved with the page (db, desk/rules, owner only) when the host offers it, otherwise on this device.
   Drawn in its own shadow root. Nothing here is shared with anyone. */
(function () {
  "use strict";
  var FIELDS = ["0 Soul", "1 Body & Mind", "2 Heart", "3 Home & Stewardship", "4 Work", "5 Creation", "6 Mission", "7 Vocation"];
  var STARTER = [
    ["Morning offering before I touch my phone.", 0], ["Lights out at 22:00.", 1], ["I finish before I start something new.", 4],
    ["No new project or system until the season review.", 3], ["I never send an email I have not read back calmly.", 2],
    ["When I fall, I begin again without punishing myself.", 0], ["Give first, then budget the rest.", 3], ["The person in front of me before the screen.", 2]
  ];
  var PEN_IDEAS = [
    "Friday penance, as the Church asks", "One hour without my phone, offered for someone", "An extra decade of the Rosary for a person I find difficult",
    "A hidden act of service no one will thank me for", "Alms given quietly", "Not complaining for a whole day", "Leaving the best seat or the last word to someone else"
  ];
  var KEY = "il-rule-board";
  var S = { rules: [], pens: [], done: {}, conf: [], mistakes: [] };
  var dbDoc = null, writing = false, dirty = false;
  function iso(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function week() { var d = new Date(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return iso(t); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) S = Object.assign(S, o); } catch (e) {}
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!dbDoc) return; if (writing) { dirty = true; return; } writing = true;
    Promise.resolve(dbDoc.set(JSON.parse(JSON.stringify(S)))).catch(function () {}).then(function () { writing = false; if (dirty) { dirty = false; save(); } });
  }
  (function connect() {
    if (!window.claude || !window.claude.use) return;
    window.claude.use("db").then(function (db) {
      if (!db) return; var doc = db.doc("desk/rules");
      return Promise.resolve(doc.get()).then(function (snap) {
        var d = snap && (typeof snap.data === "function" ? snap.data() : snap.data !== undefined ? snap.data : snap);
        var has = d && typeof d === "object" && (d.rules || d.mistakes || d.pens);
        if (has) { S = Object.assign(S, d); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} draw(); }
        dbDoc = doc; if (!has) save();
      });
    }).catch(function () {});
  })();

  var ui = { tab: "rules", edit: null, open: null };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var CSS = ":host{all:initial}*{box-sizing:border-box}" +
    ".fab{position:fixed;right:16px;top:calc(102px + env(safe-area-inset-top));z-index:9990;border:1px solid #A9C6E4;background:#F1F6FC;color:#3F6690;border-radius:999px;padding:8px 14px;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 4px 16px rgba(120,140,170,.2);cursor:pointer}" +
    ".wrap{position:fixed;inset:0;z-index:9997;background:rgba(236,242,250,.82);backdrop-filter:blur(6px);display:flex;justify-content:center;overflow:auto}" +
    ".pg{background:#FFFEFB;color:#3D4A5C;max-width:720px;width:100%;min-height:100%;padding:22px 20px 90px;font:400 16px/1.55 Inter,system-ui,sans-serif;box-shadow:0 0 40px rgba(120,140,170,.25)}" +
    "h2{font:500 30px/1.2 'Cormorant Garamond',Georgia,serif;margin:6px 0 2px;color:#2F3B4C}h3{font:600 20px/1.3 'Cormorant Garamond',Georgia,serif;margin:20px 0 6px;color:#2F3B4C}" +
    ".rub{font:600 11px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#5D84AE}.sub{color:#5B6B80;font-size:14px}.small{font-size:13px;color:#8EA0B5}" +
    ".row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;align-items:center}.tab,.chip{border:1px solid #D6E3F1;background:#fff;color:#5B6B80;border-radius:999px;padding:7px 13px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}" +
    ".tab.on{background:#8AAED4;border-color:#8AAED4;color:#fff}.chip.on{background:#E6EFF9;border-color:#8AAED4;color:#3F6690}" +
    ".card{border:1px solid #E3EAF3;border-radius:14px;padding:14px 16px;margin:10px 0;background:#fff}.card.soft{background:#F5F9FD}.card.gold{background:#FDFAF1;border-color:#E8D9B0}" +
    ".rule{font:500 21px/1.35 'Cormorant Garamond',Georgia,serif;color:#2F3B4C}.btn{border:0;background:#8AAED4;color:#fff;border-radius:999px;padding:9px 16px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}.btn.ghost{background:#fff;color:#5B6B80;border:1px solid #D6E3F1}" +
    ".lnk{border:0;background:none;color:#8EA0B5;font:500 13px Inter,system-ui,sans-serif;cursor:pointer;padding:0;margin-right:12px}.close{float:right}" +
    "textarea,input,select{width:100%;border:1px solid #D6E3F1;border-radius:12px;padding:10px;font:400 15px Inter,system-ui,sans-serif;color:#3D4A5C;background:#fff;margin:4px 0}label{font:600 12px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#8EA0B5;display:block;margin-top:8px}" +
    ".tick{width:24px;height:24px;border-radius:50%;border:1.5px solid #8AAED4;background:#fff;flex:none;cursor:pointer}.tick.on{background:#8AAED4}.line{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #EEF2F7}.line:first-child{border-top:0}";

  function tabs() {
    return '<div class="row">' + [["rules", "Life rules"], ["penance", "Penance"], ["lessons", "Mistakes & lessons"]].map(function (t) {
      return '<button class="tab' + (ui.tab === t[0] ? " on" : "") + '" data-x="tab" data-v="' + t[0] + '">' + t[1] + "</button>";
    }).join("") + "</div>";
  }
  function fieldSel(id, v) { return '<select id="' + id + '">' + FIELDS.map(function (f, i) { return '<option value="' + i + '"' + (+v === i ? " selected" : "") + ">" + f + "</option>"; }).join("") + "</select>"; }

  function viewRules() {
    var pinned = S.rules.filter(function (r) { return r.pin; }), h = "";
    var today = pinned.length ? pinned : S.rules;
    if (today.length) { var r = today[(new Date().getDate()) % today.length]; h += '<div class="card gold"><span class="rub">Today\'s rule</span><div class="rule">' + esc(r.text) + "</div>" + (r.why ? '<div class="sub">' + esc(r.why) + "</div>" : "") + "</div>"; }
    h += '<p class="sub">Short, positive, in your own words. A rule is a fence around something you love, not a stick to beat yourself with.</p>';
    h += '<div class="card soft"><label>New rule</label><input id="rt" placeholder="I …"><label>Why it matters</label><input id="rw" placeholder="Optional"><label>Field</label>' + fieldSel("rf", 0) + '<div class="row"><button class="btn" data-x="addrule">Add to my board</button></div></div>';
    for (var f = 0; f < 8; f++) {
      var list = S.rules.filter(function (r) { return +r.f === f; }); if (!list.length) continue;
      h += "<h3>" + esc(FIELDS[f]) + "</h3>" + list.map(function (r) {
        return '<div class="card"><div class="rule">' + (r.pin ? "✦ " : "") + esc(r.text) + "</div>" + (r.why ? '<div class="sub">' + esc(r.why) + "</div>" : "") + (r.from ? '<div class="small">Learned from a mistake</div>' : "") +
          '<div class="row"><button class="lnk" data-x="pin" data-v="' + r.id + '">' + (r.pin ? "Unpin" : "Pin to today") + '</button><button class="lnk" data-x="delrule" data-v="' + r.id + '">Remove</button></div></div>';
      }).join("");
    }
    var left = STARTER.filter(function (s) { return !S.rules.some(function (r) { return r.text === s[0]; }); });
    if (left.length) h += "<h3>Ideas to start with</h3><p class=\"sub\">Drawn from what you have already decided. Tap one to add it, or ignore them all.</p><div class=\"row\">" + left.map(function (s, i) { return '<button class="chip" data-x="starter" data-v="' + STARTER.indexOf(s) + '">+ ' + esc(s[0]) + "</button>"; }).join("") + "</div>";
    return h;
  }

  function viewPenance() {
    var wk = week(), done = S.done[wk] || {}, h = '<p class="sub">Penance is love that costs a little. Keep it small, hidden and joyful, chosen with your confessor or director. It never harms the body, and food is never used as punishment.</p>';
    h += "<h3>From confession</h3>";
    var open = S.conf.filter(function (c) { return !c.done; });
    h += (open.length ? open.map(function (c) { return '<div class="line"><button class="tick" data-x="confdone" data-v="' + c.id + '" aria-label="Done"></button><div>' + esc(c.text) + '<div class="small">Given ' + esc(c.date) + "</div></div></div>"; }).join("") : '<p class="sub">Nothing open.</p>') +
      '<div class="row"><input id="ct" placeholder="The penance the priest gave (not your sins)" style="flex:1"><button class="btn" data-x="addconf">Add</button></div>';
    h += "<h3>My personal penances this week</h3>";
    h += S.pens.length ? '<div class="card">' + S.pens.map(function (p) {
      return '<div class="line"><button class="tick' + (done[p.id] ? " on" : "") + '" data-x="pendone" data-v="' + p.id + '" aria-label="Done this week"></button><div style="flex:1">' + esc(p.text) + '<div class="small">' + esc(p.when || "") + (p.for ? " · offered for " + esc(p.for) : "") + '</div></div><button class="lnk" data-x="delpen" data-v="' + p.id + '">Remove</button></div>';
    }).join("") + "</div>" : '<p class="sub">None chosen yet. One is enough.</p>';
    h += '<div class="card soft"><label>Penance</label><input id="pt" placeholder="Small and concrete"><label>When</label><input id="pw" placeholder="e.g. Fridays, or once this week"><label>Offered for</label><input id="pf" placeholder="Optional: a person or intention"><div class="row"><button class="btn" data-x="addpen">Add</button></div></div>';
    var left = PEN_IDEAS.filter(function (t) { return !S.pens.some(function (p) { return p.text === t; }); });
    if (left.length) h += '<h3>Ideas</h3><div class="row">' + left.map(function (t) { return '<button class="chip" data-x="penidea" data-v="' + PEN_IDEAS.indexOf(t) + '">+ ' + esc(t) + "</button>"; }).join("") + "</div>";
    h += '<p class="small">Done for the week resets every Monday. Missing one is not a new failure; it is simply this week.</p>';
    return h;
  }

  function viewLessons() {
    var h = '<p class="sub">Name it, learn from it, release it. Write what happened and what it taught you, never a verdict on who you are. Sins belong in confession, not in a list: write here what you want to learn, and keep anything you would not want stored out of it.</p>';
    h += '<div class="card soft"><label>What happened</label><textarea id="mw" rows="2" placeholder="Facts, briefly"></textarea><label>What I learned</label><textarea id="ml" rows="2" placeholder="The lesson in one or two sentences"></textarea><label>Next time I will</label><input id="mn" placeholder="One concrete thing"><label>Field</label>' + fieldSel("mf", 0) + '<div class="row"><button class="btn" data-x="addmis">Save the lesson</button></div></div>';
    if (!S.mistakes.length) return h + '<p class="sub">Nothing here yet.</p>';
    h += "<h3>Lessons</h3>" + S.mistakes.slice().reverse().map(function (m) {
      return '<div class="card' + (m.released ? "" : "") + '"><span class="rub">' + esc(m.date) + " · " + esc(FIELDS[+m.f] || "") + "</span>" +
        (m.what ? '<div class="sub" style="margin-top:4px"><b>What happened.</b> ' + esc(m.what) + "</div>" : "") +
        '<div class="rule" style="margin-top:6px">' + esc(m.learned || "") + "</div>" + (m.next ? '<div class="sub"><b>Next time:</b> ' + esc(m.next) + "</div>" : "") +
        '<div class="row">' + (m.ruled ? '<span class="small">On your rule board</span>' : '<button class="lnk" data-x="torule" data-v="' + m.id + '">Make it a rule</button>') +
        '<button class="lnk" data-x="release" data-v="' + m.id + '">' + (m.released ? "Given to God ✓" : "Give it to God") + '</button><button class="lnk" data-x="delmis" data-v="' + m.id + '">Remove</button></div></div>';
    }).join("");
    return h;
  }

  var host, root, wrap = null;
  function val(id) { var el = root.getElementById(id); return el ? String(el.value || "").trim().slice(0, 600) : ""; }
  function draw() {
    if (!wrap) return;
    var body = ui.tab === "rules" ? viewRules() : ui.tab === "penance" ? viewPenance() : viewLessons();
    wrap.innerHTML = '<div class="pg" role="dialog" aria-label="Rule board"><button class="btn ghost close" data-x="close">Close</button><span class="rub">Rule board</span><h2>Rules, penance, lessons</h2>' + tabs() + body + "</div>";
  }
  function onClick(e) {
    if (e.target === wrap) return close();
    var b = e.target.closest ? e.target.closest("[data-x]") : null; if (!b) return;
    var x = b.getAttribute("data-x"), v = b.getAttribute("data-v"), find = function (arr) { return arr.filter(function (a) { return a.id === v; })[0]; };
    if (x === "close") return close();
    if (x === "tab") ui.tab = v;
    if (x === "addrule") { var t = val("rt"); if (t) { S.rules.push({ id: uid(), text: t, why: val("rw"), f: +val("rf") || 0, pin: false }); save(); } }
    if (x === "starter") { var s = STARTER[+v]; S.rules.push({ id: uid(), text: s[0], why: "", f: s[1], pin: false }); save(); }
    if (x === "pin") { var r = find(S.rules); if (r) { r.pin = !r.pin; save(); } }
    if (x === "delrule") { S.rules = S.rules.filter(function (r) { return r.id !== v; }); save(); }
    if (x === "addconf") { var c = val("ct"); if (c) { S.conf.push({ id: uid(), text: c, date: iso(), done: false }); save(); } }
    if (x === "confdone") { var cf = find(S.conf); if (cf) { cf.done = true; cf.doneOn = iso(); save(); } }
    if (x === "addpen") { var p = val("pt"); if (p) { S.pens.push({ id: uid(), text: p, when: val("pw"), for: val("pf") }); save(); } }
    if (x === "penidea") { S.pens.push({ id: uid(), text: PEN_IDEAS[+v], when: "", for: "" }); save(); }
    if (x === "pendone") { var wk = week(); S.done[wk] = S.done[wk] || {}; S.done[wk][v] = !S.done[wk][v]; save(); }
    if (x === "delpen") { S.pens = S.pens.filter(function (p) { return p.id !== v; }); save(); }
    if (x === "addmis") { var l = val("ml"), w = val("mw"); if (l || w) { S.mistakes.push({ id: uid(), date: iso(), what: w, learned: l, next: val("mn"), f: +val("mf") || 0 }); save(); } }
    if (x === "torule") { var m = find(S.mistakes); if (m) { S.rules.push({ id: uid(), text: m.next || m.learned, why: m.learned && m.next ? m.learned : "", f: m.f, pin: false, from: m.id }); m.ruled = true; save(); } }
    if (x === "release") { var mr = find(S.mistakes); if (mr) { mr.released = !mr.released; save(); } }
    if (x === "delmis") { S.mistakes = S.mistakes.filter(function (m) { return m.id !== v; }); save(); }
    draw();
  }
  function open() { wrap = document.createElement("div"); wrap.className = "wrap"; root.appendChild(wrap); wrap.addEventListener("click", onClick); draw(); }
  function close() { if (wrap) { wrap.remove(); wrap = null; } }
  function init() {
    host = document.createElement("div"); host.id = "il-rule-board"; document.body.appendChild(host);
    root = host.attachShadow({ mode: "open" });
    var st = document.createElement("style"); st.textContent = CSS; root.appendChild(st);
    window.IL = window.IL || {}; IL.tools = IL.tools || {}; IL.tools.ruleBoard = { open: function () { if (!wrap) open(); } }; // opened from More, so no button floats over every screen
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
