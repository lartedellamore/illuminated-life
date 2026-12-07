/* Body studio · 1 Body and Mind
   Training (barre, calisthenics, strength, cardio) and nourishment by how the body feels,
   in the spirit of a training app and a cycle-aware food app, written fresh for this house.
   Programmes, ladders and meal ideas are original. Nothing here counts calories.
   Saved with the page (db, desk/body) when the host offers it, otherwise on this device.
   Drawn in its own shadow root so it never touches the app's styles. */
(function () {
  "use strict";

  /* ───────── content ───────── */
  var SESS = {
    strA: { name: "Strength A", kind: "Strength", place: "Gym", min: 40, note: "Two reps left in the tank on every set. Add a little weight when the last set feels easy.",
      ex: [["Goblet squat", "3 × 8"], ["Romanian deadlift", "3 × 8"], ["Dumbbell bench press or push-up", "3 × 8"], ["One-arm row", "3 × 10 each side"], ["Pallof press", "2 × 10 each side"], ["Calf raise on a step", "2 × 15"]] },
    strB: { name: "Strength B", kind: "Strength", place: "Gym", min: 40, note: "Slow on the way down, strong on the way up.",
      ex: [["Rear-foot split squat", "3 × 8 each side"], ["Hip thrust", "3 × 10"], ["Standing overhead press", "3 × 8"], ["Lat pulldown or assisted pull-up", "3 × 8"], ["Dead bug", "2 × 8 each side"], ["Farmer carry", "3 × 30 m"]] },
    cali: { name: "Calisthenics skills", kind: "Calisthenics", place: "Gym or park", min: 40, note: "Work each ladder at your current level. Quality first: stop a set when form breaks.", ladders: true },
    barre1: { name: "Barre · Pliés and port de bras", kind: "Barre", place: "Home, at a chair", min: 20, note: "Long neck, soft shoulders, turnout from the hips, never the knees.",
      ex: [["Pliés in first, slow", "2 × 10"], ["Pliés in second with relevé", "2 × 10"], ["Tendus front, side, back", "8 each side"], ["Relevé holds in first", "3 × 20 s"], ["Port de bras with a deep breath", "4 slow"], ["Hamstring and hip flexor stretch", "1 min each side"]] },
    barre2: { name: "Barre · Legs and seat", kind: "Barre", place: "Home, at a chair", min: 20, note: "Small, controlled pulses. The burn is fine, pain is not.",
      ex: [["Parallel chair squat pulses", "3 × 20"], ["Attitude back lifts", "2 × 15 each side"], ["Arabesque lifts", "2 × 12 each side"], ["Passé balance", "3 × 20 s each side"], ["Side leg lifts on the floor", "2 × 15 each side"], ["Figure-four stretch", "1 min each side"]] },
    barre3: { name: "Barre · Core and arms", kind: "Barre", place: "Home, on a mat", min: 20, note: "Breathe out on effort; the ribs knit together.",
      ex: [["Forearm plank", "3 × 30 s"], ["Side plank with leg lift", "2 × 8 each side"], ["Port de bras with light weights or water bottles", "2 × 12"], ["Tricep dips at the chair", "2 × 10"], ["Hollow body rocks", "2 × 10"], ["Cobra and child's pose", "1 min"]] },
    ballet: { name: "Ballet class", kind: "Ballet", place: "Your studio", min: 60, note: "The teacher leads. Afterwards, write one correction to remember.", ex: [] },
    zone2: { name: "Long run with prayer", kind: "Cardio", place: "Outside", min: 120, note: "Conversational pace: you could pray the Rosary aloud. Walk the hills if you need to.", ex: [["Easy warm-up walk", "5 min"], ["Steady easy running", "the rest"], ["Strides, relaxed", "4 × 15 s, optional"], ["Calf and hip stretch", "5 min"]] },
    intervals: { name: "Cardio intervals", kind: "Cardio", place: "Outside or bike", min: 30, note: "Hard means about 8 out of 10, not all-out.", ex: [["Easy warm-up", "8 min"], ["Hard", "6 × 2 min"], ["Easy between", "2 min each"], ["Easy cool-down", "6 min"]] },
    mobility: { name: "Gentle mobility", kind: "Recovery", place: "Home", min: 20, note: "For heavy days, cramps or poor sleep. This still counts.", ex: [["Cat and cow", "1 min"], ["Hip circles and deep squat hold", "2 min"], ["Thoracic rotations", "8 each side"], ["Legs up the wall", "3 min"], ["Slow breathing, out longer than in", "3 min"]] }
  };
  /* Her week: strength 9:20 Mon–Sat, ballet Tuesday, barre in the evening, long run Sunday. */
  var WEEK = { 0: ["zone2"], 1: ["strA", "barre1"], 2: ["ballet", "barre3"], 3: ["strB", "barre2"], 4: ["cali", "barre1"], 5: ["strA", "barre3"], 6: ["cali", "intervals"] };
  var DAYN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  var LADDERS = [
    ["Push", ["Wall push-up 3 × 12", "Incline push-up 3 × 10", "Knee push-up 3 × 10", "Push-up 3 × 5", "Push-up 3 × 10", "Diamond push-up 3 × 8", "Archer push-up 3 × 5 each side"]],
    ["Pull", ["Scapula pulls 3 × 8", "Inverted row 3 × 8", "Pull-up negatives 3 × 3 (5 s down)", "Band-assisted pull-up 3 × 5", "One pull-up, 3 sets", "Pull-up 3 × 3", "Pull-up 3 × 6"]],
    ["Legs", ["Box squat 3 × 12", "Split squat 3 × 10 each side", "Rear-foot split squat 3 × 8 each side", "Skater squat to a box 3 × 6 each side", "Pistol to a box 3 × 5 each side", "Pistol squat 3 × 3 each side"]],
    ["Core", ["Dead bug 3 × 8 each side", "Hollow hold 3 × 20 s", "Hollow hold 3 × 40 s", "Tuck L-sit on parallettes 3 × 10 s", "One-leg L-sit 3 × 10 s", "L-sit 3 × 10 s"]],
    ["Handstand", ["Wall plank, hands under shoulders 3 × 30 s", "Feet up the wall at 45° 3 × 30 s", "Chest-to-wall handstand 3 × 20 s", "Chest-to-wall handstand 3 × 45 s", "Kick-up to the wall and away, 10 tries", "Freestanding balance attempts, 10 min"]]
  ];
  var LADDER_RULE = "Move up a step when you can do every set of your current step cleanly, two sessions in a row.";

  var SYMPTOMS = [
    ["period", "Bleeding today"], ["cramps", "Cramps"], ["bloat", "Bloating"], ["tired", "Low energy"], ["energised", "Lots of energy"],
    ["cravings", "Sweet cravings"], ["mood", "Low or tender mood"], ["sleep", "Slept badly"], ["head", "Headache"], ["skin", "Breakouts"], ["anxious", "Restless or anxious"]
  ];
  /* For each feeling: what may help, what to keep lighter, how to move. Whole, gluten-free food. */
  var NOURISH = {
    period: { go: ["Iron: lentils, chickpeas, spinach, beef or lamb if you eat it, pumpkin seeds", "Vitamin C beside iron: lemon, peppers, kiwi, berries", "Warm, cooked meals and plenty of water"], easy: ["Black tea or coffee with an iron-rich meal: have it an hour apart"], move: "Move as you feel: barre or a walk are good days, strength if you feel strong." },
    cramps: { go: ["Magnesium: pumpkin seeds, almonds, leafy greens, cacao, buckwheat", "Omega-3: salmon, sardines, walnuts, ground flax", "Ginger tea and warmth on the belly"], easy: ["Very salty or very sugary snacks, which can make you feel worse"], move: "Gentle mobility or an easy walk often eases cramps." },
    bloat: { go: ["Cooked vegetables over raw today", "Fennel, peppermint or ginger tea", "Water through the day, potassium from banana, avocado, sweet potato"], easy: ["Fizzy drinks, very salty food, large raw salads"], move: "A walk after meals helps digestion." },
    tired: { go: ["Protein at every meal: eggs, fish, legumes, yoghurt", "Slow carbohydrates: oats, buckwheat, sweet potato, rice", "Iron and B12 if you are also bleeding"], easy: ["Long gaps without eating, and coffee in place of food"], move: "Lighter session: barre or mobility. Rest is part of training." },
    energised: { go: ["Enough fuel for a strong session: carbohydrate and protein before and after", "Fresh, colourful vegetables and fruit"], easy: ["Training hard on too little food"], move: "A good day to try the next step on a ladder or add weight." },
    cravings: { go: ["Protein and fibre with every meal", "Dates with almond butter, dark chocolate, baked apple with cinnamon", "Regular meals; hunger before a period is real"], easy: ["Fighting the hunger all day and then giving in at night"], move: "A short walk when a craving comes; then eat something good if you are hungry." },
    mood: { go: ["Regular meals, no skipping", "Omega-3 fish or walnuts, oats, leafy greens", "Daylight: a walk in the morning light"], easy: ["Alcohol and long screen evenings"], move: "Move outside if you can, even ten minutes. Tell someone how you feel." },
    sleep: { go: ["A warm, early dinner with slow carbohydrate", "Magnesium-rich foods; a kiwi or warm milk in the evening if you like"], easy: ["Caffeine after midday, heavy late meals"], move: "Keep training light today; go to bed on time tonight." },
    head: { go: ["Water first, and a proper meal", "Magnesium-rich foods"], easy: ["Skipping meals, too little water"], move: "Rest or gentle mobility. A sudden or severe headache needs a doctor." },
    skin: { go: ["Zinc: pumpkin seeds, legumes, eggs", "Omega-3 and colourful vegetables", "Water and sleep"], easy: ["Very sugary snacks and processed food"], move: "Shower soon after sweaty training." },
    anxious: { go: ["Regular meals with protein to keep you steady", "Warm drinks: chamomile or lemon balm", "Magnesium-rich foods"], easy: ["Caffeine on an empty stomach"], move: "Slow breathing, a walk, or barre with music." }
  };
  var MEALS = [
    ["Lentil, kale and lemon soup", ["period", "tired", "cramps", "mood"]],
    ["Salmon, sweet potato and sautéed greens", ["cramps", "mood", "skin", "tired", "energised"]],
    ["Buckwheat porridge with pumpkin seeds, berries and cinnamon", ["cramps", "period", "tired", "head", "sleep"]],
    ["Spinach omelette with avocado and rice cakes", ["tired", "energised", "skin", "anxious"]],
    ["Chickpea and spinach curry with brown rice", ["period", "tired", "mood", "cravings"]],
    ["Quinoa bowl with roasted vegetables, feta or tofu and tahini", ["energised", "skin", "cravings"]],
    ["Cooked carrot, fennel and ginger soup", ["bloat", "anxious", "head"]],
    ["Oats soaked overnight with flax, kiwi and yoghurt", ["sleep", "bloat", "mood"]],
    ["Beef or bean stew with root vegetables", ["period", "tired", "cramps"]],
    ["Sardines on gluten-free toast with tomato and lemon", ["cramps", "mood", "skin"]],
    ["Baked apple with cinnamon, walnuts and yoghurt", ["cravings", "sleep", "anxious"]],
    ["Rice, steamed fish, courgette and ginger", ["bloat", "head", "anxious"]]
  ];

  /* ───────── state ───────── */
  var KEY = "il-body-studio";
  var S = { videos: {}, periods: [], checks: {}, log: [], levels: { Push: 0, Pull: 0, Legs: 0, Core: 0, Handstand: 0 }, meals: [] };
  var dbDoc = null, writing = false, dirty = false;
  function todayISO(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function loadLocal() { try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o) S = Object.assign(S, o); } catch (e) {} }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!dbDoc) return;
    if (writing) { dirty = true; return; }
    writing = true;
    Promise.resolve(dbDoc.set(JSON.parse(JSON.stringify(S)))).catch(function () {}).then(function () { writing = false; if (dirty) { dirty = false; save(); } });
  }
  loadLocal();
  (function connect() {
    if (!window.claude || !window.claude.use) return;
    window.claude.use("db").then(function (db) {
      if (!db) return; var doc = db.doc("desk/body");
      return Promise.resolve(doc.get()).then(function (snap) {
        var d = snap && (typeof snap.data === "function" ? snap.data() : snap.data !== undefined ? snap.data : snap);
        if (d && typeof d === "object" && (d.log || d.checks)) { S = Object.assign(S, d); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} draw(); }
        dbDoc = doc; if (!d || !(d.log || d.checks)) save();
      });
    }).catch(function () {});
  })();

  function cycleDay() {
    if (!S.periods.length) return null;
    var last = S.periods.slice().sort().pop(), a = new Date(last + "T12:00:00"), b = new Date(todayISO() + "T12:00:00");
    var n = Math.round((b - a) / 86400000) + 1; return n > 0 && n < 60 ? n : null;
  }
  function avgCycle() {
    var p = S.periods.slice().sort(); if (p.length < 2) return null; var t = 0;
    for (var i = 1; i < p.length; i++) t += (new Date(p[i]) - new Date(p[i - 1])) / 86400000;
    return Math.round(t / (p.length - 1));
  }
  function phaseWords(n) {
    if (!n) return "Log the first day of your period to see your cycle day.";
    var len = avgCycle() || 28;
    if (n <= 5) return "Day " + n + " · around your period";
    if (n < len - 14) return "Day " + n + " · the first half of your cycle";
    if (n <= len - 12) return "Day " + n + " · around ovulation (an estimate)";
    return "Day " + n + " · the second half of your cycle";
  }
  function todayCheck() { return S.checks[todayISO()] || []; }

  /* ───────── view ───────── */
  var ui = { tab: "today", sess: null, done: {}, note: "", ask: "", answer: "", busy: false, img: null };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var CSS = ":host{all:initial}*{box-sizing:border-box}" +
    ".fab{position:fixed;right:16px;top:calc(58px + env(safe-area-inset-top));z-index:9990;border:1px solid #9CCBA5;background:#F2F9F3;color:#3E7A4D;border-radius:999px;padding:8px 14px;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 4px 16px rgba(120,140,170,.2);cursor:pointer}" +
    ".wrap{position:fixed;inset:0;z-index:9996;background:rgba(236,244,240,.8);backdrop-filter:blur(6px);display:flex;justify-content:center;overflow:auto}" +
    ".pg{background:#FFFEFB;color:#3D4A5C;max-width:720px;width:100%;min-height:100%;padding:22px 20px 90px;font:400 16px/1.55 Inter,system-ui,sans-serif;box-shadow:0 0 40px rgba(120,160,140,.25)}" +
    "h2{font:500 30px/1.2 'Cormorant Garamond',Georgia,serif;margin:6px 0 2px;color:#2F3B4C}h3{font:600 20px/1.3 'Cormorant Garamond',Georgia,serif;margin:20px 0 6px;color:#2F3B4C}" +
    ".rub{font:600 11px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#5E9A6C}.sub{color:#5B6B80;font-size:14px}" +
    ".row{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tab,.chip{border:1px solid #D4E6D8;background:#fff;color:#5B6B80;border-radius:999px;padding:7px 13px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}" +
    ".tab.on{background:#7DB88B;border-color:#7DB88B;color:#fff}.chip.on{background:#E3F2E6;border-color:#7DB88B;color:#2F6B3E}" +
    ".card{border:1px solid #E3ECE6;border-radius:14px;padding:14px 16px;margin:10px 0;background:#fff}.card.soft{background:#F6FBF7}.card.gold{background:#FDFAF1;border-color:#E8D9B0}" +
    ".ex{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #EEF3F0}.ex:first-child{border-top:0}.tick{width:24px;height:24px;border-radius:50%;border:1.5px solid #7DB88B;background:#fff;flex:none;cursor:pointer}.tick.on{background:#7DB88B}" +
    ".btn{border:0;background:#7DB88B;color:#fff;border-radius:999px;padding:9px 16px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}.btn.ghost{background:#fff;color:#5B6B80;border:1px solid #D4E6D8}.btn[disabled]{opacity:.6}" +
    ".close{float:right}ul{padding-left:20px;margin:6px 0}li{margin:3px 0}textarea,input[type=date]{width:100%;border:1px solid #D4E6D8;border-radius:12px;padding:10px;font:400 15px Inter,system-ui,sans-serif;color:#3D4A5C;background:#fff}" +
    ".lvl{display:flex;justify-content:space-between;align-items:center;gap:8px}.small{font-size:13px;color:#8EA0B5}.ans{white-space:pre-wrap}.vids{display:flex;gap:14px;align-items:center;margin-top:4px;font:600 13px Inter,system-ui,sans-serif}.vids a{color:#3E7A4D;text-decoration:none}.see{color:#B8954A!important;font-weight:600!important}.model{margin:8px 0 4px;padding:10px;border:1px solid #E8D9B0;border-radius:12px;background:#FFFDF6}.mimg{font:italic 500 18px/1.4 'Cormorant Garamond',Georgia,serif;color:#2F3B4C;margin:8px 0 2px}.lnk{border:0;background:none;color:#8EA0B5;font:500 13px Inter,system-ui,sans-serif;cursor:pointer;padding:0}";

  function tabs() {
    return '<div class="row">' + [["today", "Today"], ["train", "Train"], ["ladders", "Skills"], ["nourish", "Nourish"], ["log", "Log"]].map(function (t) {
      return '<button class="tab' + (ui.tab === t[0] ? " on" : "") + '" data-x="tab" data-v="' + t[0] + '">' + t[1] + "</button>";
    }).join("") + "</div>";
  }
  function sessCard(id, small) {
    var s = SESS[id];
    return '<div class="card' + (small ? "" : " soft") + '"><span class="rub">' + esc(s.kind) + " · " + s.min + " min · " + esc(s.place) + "</span><h3>" + esc(s.name) + '</h3><p class="sub">' + esc(s.note) + '</p><button class="btn" data-x="open" data-v="' + id + '">Start</button></div>';
  }
  function adjust() {
    var c = todayCheck();
    if (c.indexOf("cramps") >= 0 || c.indexOf("tired") >= 0 || c.indexOf("sleep") >= 0) return "You logged a heavier day. Swap a hard session for barre or gentle mobility if your body asks for it. That is wisdom, not weakness.";
    if (c.indexOf("energised") >= 0) return "You feel strong today: a good day to move up a step on a ladder.";
    return "";
  }
  function viewToday() {
    var d = new Date().getDay(), plan = WEEK[d], h = '<p class="sub">' + esc(DAYN[d]) + " · " + esc(phaseWords(cycleDay())) + "</p>";
    var a = adjust(); if (a) h += '<div class="card gold">' + esc(a) + "</div>";
    h += "<h3>Today's training</h3>" + plan.map(function (id) { return sessCard(id); }).join("");
    var c = todayCheck();
    h += "<h3>How do you feel?</h3>" + chips() + (c.length ? '<button class="btn ghost" data-x="tab" data-v="nourish">See what may help</button>' : "");
    return h;
  }
  function chips() {
    var c = todayCheck();
    return '<div class="row">' + SYMPTOMS.map(function (s) { return '<button class="chip' + (c.indexOf(s[0]) >= 0 ? " on" : "") + '" data-x="sym" data-v="' + s[0] + '">' + esc(s[1]) + "</button>"; }).join("") + "</div>";
  }
  function viewTrain() {
    if (ui.sess) {
      var s = SESS[ui.sess], h = '<button class="btn ghost" data-x="back">All sessions</button><span class="rub" style="display:block;margin-top:14px">' + esc(s.kind) + " · " + s.min + " min</span><h3>" + esc(s.name) + '</h3><p class="sub">' + esc(s.note) + '</p><p class="small">◇ shows a moving line drawing and the image to hold in mind. ▶ opens demonstrations on YouTube. Found one you trust? Pin it, and that exact video shows here next time.</p>';
      if (s.ladders) h += '<p class="sub">Today: one round of each ladder at your level, three sets each, rest 90 seconds.</p>' + LADDERS.map(function (L, i) { return exRow(i, L[0] + ": " + L[1][S.levels[L[0]] || 0], ""); }).join("");
      else h += '<div class="card">' + (s.ex.length ? s.ex.map(function (e, i) { return exRow(i, e[0], e[1]); }).join("") : '<p class="sub">Enjoy the class.</p>') + "</div>";
      h += '<p class="sub">A word about today (optional)</p><textarea id="note" rows="2" placeholder="How it felt, a correction, a weight used"></textarea><div class="row"><button class="btn" data-x="finish">Save to my log</button></div>';
      return h;
    }
    var h2 = '<p class="sub">Your week: strength at 9:20 from Monday to Saturday, ballet on Tuesday, barre in the evening, a long run on Sunday.</p>';
    h2 += '<div class="card soft">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { return "<div><b>" + DAYN[d].slice(0, 3) + "</b> · " + WEEK[d].map(function (id) { return esc(SESS[id].name); }).join(" + ") + "</div>"; }).join("") + "</div>";
    ["Strength", "Calisthenics", "Barre", "Ballet", "Cardio", "Recovery"].forEach(function (k) {
      h2 += "<h3>" + k + "</h3>" + Object.keys(SESS).filter(function (id) { return SESS[id].kind === k; }).map(function (id) { return sessCard(id, true); }).join("");
    });
    return h2;
  }
  function vidQuery(name) {
    var k = ui.sess && SESS[ui.sess] ? SESS[ui.sess].kind : "";
    var clean = String(name).replace(/^(Push|Pull|Legs|Core|Handstand): /, "").replace(/\s+\d.*$/, "").replace(/ or .*$/, "");
    var extra = k === "Barre" ? " barre tutorial" : k === "Calisthenics" ? " calisthenics progression tutorial" : k === "Recovery" ? " mobility tutorial" : k === "Cardio" ? " running tutorial" : " proper form";
    return "https://www.youtube.com/results?search_query=" + encodeURIComponent(clean + extra);
  }
  function seeIt(key, name) {
    if (ui.see !== key || !window.IL_MOVES) return "";
    var m = window.IL_MOVES.model(name);
    return '<div class="model">' + window.IL_MOVES.svg(name) + '<p class="mimg">' + esc(m.image) + "</p><ul>" + m.cues.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div>";
  }
  function exRow(i, name, dose) {
    var key = String(name).replace(/^(Push|Pull|Legs|Core|Handstand): /, ""), mine = S.videos && S.videos[key];
    var pin = ui.pin === key ? '<div class="row"><input id="pinurl" type="url" placeholder="Paste a https:// video link" style="flex:1;border:1px solid #D4E6D8;border-radius:10px;padding:8px;font:400 14px Inter,system-ui,sans-serif"><button class="btn" data-x="pinsave" data-v="' + esc(key) + '">Save</button></div>' : "";
    return '<div class="ex"><button class="tick' + (ui.done[i] ? " on" : "") + '" data-x="tick" data-v="' + i + '" aria-label="Done"></button><div style="flex:1"><div>' + esc(name) + '</div><div class="small">' + esc(dose) + "</div>" +
      '<div class="vids"><button class="lnk see" data-x="see" data-v="' + esc(key) + '">' + (ui.see === key ? "◇ Hide" : "◇ See it") + "</button>" + (mine ? '<a href="' + esc(mine) + '" target="_blank" rel="noopener">▶ My video</a>' : '<a href="' + vidQuery(name) + '" target="_blank" rel="noopener">▶ Watch how</a>') +
      '<button class="lnk" data-x="pin" data-v="' + esc(key) + '">' + (mine ? "Change video" : "Pin a video") + "</button></div>" + pin + seeIt(key, name) + "</div></div>";
  }
  function viewLadders() {
    return '<p class="sub">' + esc(LADDER_RULE) + "</p>" + LADDERS.map(function (L) {
      var lv = S.levels[L[0]] || 0;
      return '<div class="card"><div class="lvl"><div><span class="rub">' + esc(L[0]) + " · step " + (lv + 1) + " of " + L[1].length + "</span><div><b>" + esc(L[1][lv]) + '</b></div><div class="small">Next: ' + esc(L[1][lv + 1] || "You have reached the top. Keep it beautiful.") + '</div></div><div class="row"><button class="btn ghost" data-x="lvl" data-v="' + L[0] + '|-1">−</button><button class="btn" data-x="lvl" data-v="' + L[0] + '|1">+</button></div></div></div>';
    }).join("");
  }
  function viewNourish() {
    var c = todayCheck(), h = '<p class="sub">' + esc(phaseWords(cycleDay())) + ". Tell it how you feel today; it matches food and movement to that, not to a guessed phase.</p>" + chips();
    if (!c.length) return h + '<p class="sub">Choose what is true today.</p>' + photoBlock();
    c.forEach(function (k) {
      var n = NOURISH[k]; if (!n) return; var name = SYMPTOMS.filter(function (s) { return s[0] === k; })[0][1];
      h += '<div class="card"><span class="rub">' + esc(name) + "</span><p><b>May help</b></p><ul>" + n.go.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul><p><b>Keep lighter</b></p><ul>" + n.easy.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + '</ul><p class="sub">' + esc(n.move) + "</p></div>";
    });
    var ideas = MEALS.map(function (m) { return [m[0], m[1].filter(function (t) { return c.indexOf(t) >= 0; }).length]; }).filter(function (m) { return m[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
    if (ideas.length) h += "<h3>Three meal ideas</h3>" + ideas.map(function (m) { return '<div class="card soft">' + esc(m[0]) + "</div>"; }).join("");
    h += '<p class="small">Gluten-free, whole food. This is general guidance, not medical advice: research on eating by cycle phase is still thin. Pain that stops your day, very heavy bleeding or a missed period belongs with your doctor.</p>';
    return h + photoBlock();
  }
  function photoBlock() {
    return '<h3>Ask about a meal or a day</h3><p class="sub">Describe how you feel or what you ate, or add a photo of your plate. Claude answers with what the meal gives you and what could round it out. No calories.</p>' +
      '<textarea id="ask" rows="2" placeholder="e.g. Day 2, tired and crampy, I had oats and coffee">' + esc(ui.ask) + '</textarea><div class="row"><label class="btn ghost" style="display:inline-block">Add photo<input id="photo" type="file" accept="image/*" capture="environment" hidden></label><button class="btn" data-x="ask"' + (ui.busy ? " disabled" : "") + ">" + (ui.busy ? "Thinking…" : "Ask") + "</button>" + (ui.img ? '<span class="small">Photo added</span>' : "") + "</div>" +
      (ui.answer ? '<div class="card soft ans" id="answer"></div><button class="btn ghost" data-x="keepmeal">Save to my log</button>' : "");
  }
  function viewLog() {
    var h = '<h3>Cycle</h3><p class="sub">' + esc(phaseWords(cycleDay())) + (avgCycle() ? " · average cycle " + avgCycle() + " days" : "") + '</p><div class="row"><input type="date" id="pd" value="' + todayISO() + '" style="max-width:200px"><button class="btn" data-x="period">First day of my period</button></div>';
    if (S.periods.length) h += '<p class="small">Logged: ' + S.periods.slice().sort().reverse().slice(0, 6).map(esc).join(" · ") + "</p>";
    var wk = S.log.filter(function (l) { return (new Date() - new Date(l.date)) / 86400000 < 7; });
    h += "<h3>This week</h3><p class=\"sub\">" + wk.length + " session" + (wk.length === 1 ? "" : "s") + " logged in the last seven days.</p>";
    h += "<h3>Training log</h3>" + (S.log.length ? S.log.slice().reverse().slice(0, 20).map(function (l) { return '<div class="card"><span class="rub">' + esc(l.date) + "</span><div><b>" + esc(l.name) + "</b> · " + l.done + "/" + l.total + " done</div>" + (l.note ? '<div class="sub">' + esc(l.note) + "</div>" : "") + "</div>"; }).join("") : '<p class="sub">Nothing yet. Start a session from Today.</p>');
    if (S.meals.length) h += "<h3>Meal notes</h3>" + S.meals.slice().reverse().slice(0, 10).map(function (m) { return '<div class="card"><span class="rub">' + esc(m.date) + '</span><div class="sub ans">' + esc(m.text) + "</div></div>"; }).join("");
    h += '<p class="small">Apple Health cannot be read from a web page. Log your period start here, and keep recording workouts on your Watch as usual.</p>';
    return h;
  }

  var host = null, root = null, wrap = null;
  function draw() {
    if (!wrap) return;
    var body = ui.tab === "today" ? viewToday() : ui.tab === "train" ? viewTrain() : ui.tab === "ladders" ? viewLadders() : ui.tab === "nourish" ? viewNourish() : viewLog();
    wrap.innerHTML = '<div class="pg" role="dialog" aria-label="Body studio"><button class="btn ghost close" data-x="close">Close</button><span class="rub">1 · Body and Mind</span><h2>Body studio</h2>' + tabs() + body + "</div>";
    var a = root.getElementById("answer"); if (a) a.textContent = ui.answer;
    var f = root.getElementById("photo"); if (f) f.addEventListener("change", function () { ui.img = f.files && f.files[0] || null; ui.ask = (root.getElementById("ask") || {}).value || ui.ask; draw(); });
  }
  function ask() {
    var t = root.getElementById("ask"); ui.ask = t ? t.value.trim() : ui.ask;
    if (!ui.ask && !ui.img) return;
    window.claude.use("sample").then(function (sample) {
      if (!sample) { ui.answer = "Asking Claude is not available in this view."; draw(); return; }
      ui.busy = true; ui.answer = ""; draw();
      var prompt = "You are a warm, precise holistic nutrition guide inside a Catholic woman's private life app. She eats organic, gluten-free whole food and reacts badly to processed food. " +
        "Today she reports: " + (todayCheck().map(function (k) { return SYMPTOMS.filter(function (s) { return s[0] === k; })[0][1]; }).join(", ") || "nothing logged") + ". " + phaseWords(cycleDay()) + ".\n" +
        "Her message: " + (ui.ask || "(see the photo of her meal)") + "\n" +
        "Answer in at most 120 words, in plain sentences, in the language of her message. Say what the meal or day gives her (protein, iron, fibre, magnesium, omega-3, vitamins), and one or two gentle additions that would round it out. " +
        "Never give calories, portion limits, weight or body comments, or advice to restrict or skip food. If she describes severe pain, very heavy bleeding, fainting or another red flag, kindly advise her to see her doctor.";
      var opts = { modelTier: "quick", onText: function (o) { ui.answer = o.text; var el = root.getElementById("answer"); if (el) el.textContent = o.text; else draw(); } };
      var go = function () { return sample(prompt, opts); };
      var p = ui.img ? sample.limits().then(function (l) { if (l && l.images) opts.images = [ui.img]; return go(); }) : go();
      return p.then(function (r) { ui.answer = (r && r.text) || ui.answer; }).catch(function (e) { ui.answer = e && e.code === "rate_limited" ? "Too many questions just now. Try again in a little while." : "That did not work. Nothing was saved."; })
        .then(function () { ui.busy = false; draw(); });
    });
  }
  function onClick(e) {
    if (e.target === wrap) return close();
    var b = e.target.closest ? e.target.closest("[data-x]") : null; if (!b) return;
    var x = b.getAttribute("data-x"), v = b.getAttribute("data-v");
    if (x === "close") return close();
    if (x === "tab") { ui.tab = v; ui.sess = null; }
    if (x === "open") { ui.tab = "train"; ui.sess = v; ui.done = {}; }
    if (x === "back") ui.sess = null;
    if (x === "tick") ui.done[v] = !ui.done[v];
    if (x === "see") ui.see = ui.see === v ? null : v;
    if (x === "pin") ui.pin = ui.pin === v ? null : v;
    if (x === "pinsave") { var u = ((root.getElementById("pinurl") || {}).value || "").trim(); if (/^https:\/\/\S+$/.test(u)) { S.videos = S.videos || {}; S.videos[v] = u.slice(0, 500); save(); ui.pin = null; } }
    if (x === "finish") {
      var s = SESS[ui.sess], total = s.ladders ? LADDERS.length : s.ex.length, n = Object.keys(ui.done).filter(function (k) { return ui.done[k]; }).length, note = (root.getElementById("note") || {}).value || "";
      S.log.push({ date: todayISO(), id: ui.sess, name: s.name, done: n, total: total, note: note.slice(0, 300) }); if (S.log.length > 400) S.log = S.log.slice(-400);
      save(); ui.sess = null; ui.tab = "log";
    }
    if (x === "lvl") { var p = v.split("|"), L = LADDERS.filter(function (l) { return l[0] === p[0]; })[0]; S.levels[p[0]] = Math.max(0, Math.min(L[1].length - 1, (S.levels[p[0]] || 0) + (+p[1]))); save(); }
    if (x === "sym") { var d = todayISO(), c = (S.checks[d] || []).slice(), i = c.indexOf(v); if (i >= 0) c.splice(i, 1); else c.push(v); S.checks[d] = c; if (v === "period" && i < 0 && !S.periods.some(function (p) { return (new Date(d) - new Date(p)) / 86400000 < 10 && new Date(d) >= new Date(p); })) S.periods.push(d); save(); }
    if (x === "period") { var pd = (root.getElementById("pd") || {}).value; if (/^\d{4}-\d{2}-\d{2}$/.test(pd) && S.periods.indexOf(pd) < 0) { S.periods.push(pd); save(); } }
    if (x === "ask") return ask();
    if (x === "keepmeal") { S.meals.push({ date: todayISO(), text: ((ui.ask ? ui.ask + "\n\n" : "") + ui.answer).slice(0, 1200) }); if (S.meals.length > 200) S.meals = S.meals.slice(-200); save(); ui.answer = ""; ui.ask = ""; ui.img = null; ui.tab = "log"; }
    draw();
  }
  function open() { wrap = document.createElement("div"); wrap.className = "wrap"; root.appendChild(wrap); wrap.addEventListener("click", onClick); draw(); }
  function close() { if (wrap) { wrap.remove(); wrap = null; } }
  function init() {
    host = document.createElement("div"); host.id = "il-body-studio"; document.body.appendChild(host);
    root = host.attachShadow({ mode: "open" });
    var st = document.createElement("style"); st.textContent = CSS; root.appendChild(st);
    window.IL = window.IL || {}; IL.tools = IL.tools || {}; IL.tools.bodyStudio = { open: function () { if (!wrap) open(); } }; // opened from More, so no button floats over every screen
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
