/* Illuminated Life · the app
   Plain JavaScript, no build step, no dependencies.
   State lives in one object, saved to this browser only (localStorage).
   Diary photographs are the one exception: they are too large, so js/photos.js keeps them in IndexedDB,
   and the state holds only each day's ordered list of { id, caption }.
   Screens are functions that return HTML strings; one click handler reads data-act.
   Every value that comes from the user or from a backup passes through esc() on its way into HTML.

   ── For other scripts (the Guide): window.IL.api ──
   A small, stable doorway into the app. Every call goes the same way as a tap on the screen:
   the value is checked, the state is normalised and saved on this device, and the screen is drawn again.
     IL.api.getState()            a copy of everything saved (changing the copy changes nothing)
     IL.api.addPractice({ title, field, cadence, time, weekday, note, companion })
                                  adds one practice to the Rule and returns its id, or null if it has no title.
                                  cadence: "day", "week", "month" or "year". field: a field id such as "soul".
                                  time: "07:30". weekday: 0 (Sunday) to 6, or a name such as "friday"; weekly only.
                                  companion: the id of a companion app, such as "laudate".
     IL.api.setFloor([a, b, c])   the three floor lines
     IL.api.setSeasonField(id)    this season's field; the ninety days begin today. Returns false for an unknown id.
     IL.api.setSteward(patch)     any of { baptism: "YYYY-MM-DD", patron, stateOfLife, call, gifts: [a, b, c] }
     IL.api.iconoSummary()        the latest Icon Screen synthesis, or null if it has not been taken
     IL.api.makeICS(opts)         the whole Rule as calendar text (RFC 5545). opts: { feasts: true } adds the principal feasts.
     IL.api.makeDayICS(iso)       one day's plan as calendar text: single events, nothing repeating
     IL.api.go(route)             "today", "fields", "rule", "diary", "diary/examen", "more", "more/model", "more/icon" ...
     IL.api.removePractice(id)    takes one practice out of the Rule. Returns true if it was there.
     IL.api.setChurch(patch)      any of { parish, confession, ahead, beside, behind }
     IL.api.setMovements(id, m)   the four lines of one field: any of { receive, bless, spend, return }
     IL.api.setDay(patch)         the shape of a day: any of { wake, workStart, workEnd, bed: "HH:MM", workVaries, restDay: 0 to 6 }
     IL.api.setName(name)         what the Guide calls the person
     IL.api.addCommitment({ title, start, end, date | weekday })   a fixed commitment on one date, or every week. Returns its id.
     IL.api.removeCommitment(id)
     IL.api.finishGuide(ids)      marks the Guide as used today, clears its draft, and notes which practices it added
     IL.api.batch(fn)             runs several calls and draws the screen once at the end
   The pure scoring of the Icon Screen is on IL.icono, and its words on IL.ICONO (js/icons.js).
   The Guide, My day and the calendar screen are in js/guide.js, which is loaded before this file. */

(function () {
  "use strict";
  const { RINGS, LEVELS, MOVES, FIELDS, LAWS, PRECEPTS, PRAYERS, VERSES, EXAMEN, BUCKETS, DEFAULT_RULE, COMPANIONS, ANCHOR_HINTS, ICONO } = IL;
  const icono = IL.icono;
  const L = IL.liturgy;
  const KEY = "illuminated-life-v1";
  const LOCALE = "en-GB"; // one fixed locale, so dates read the same on every device
  const PREVIEW = window.IL_HOST === "preview"; // set only in the hosted preview, where files and printing are blocked
  const root = document.getElementById("app");
  const GUIDE = IL.guide || null; // js/guide.js: the Guide, My day, the calendar screen
  const PHOTOS = IL.photos || null; // js/photos.js: where diary photographs are kept
  const PHOTO_ID = /^[a-z0-9]{6,24}$/, PHOTO_MAX = 10;

  /* ───────── helpers ───────── */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"'`]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9) || "r" + Date.now();
  const todayISO = () => L.iso(new Date());
  const fieldById = (id) => IL.fieldById(id);
  const canonField = (id) => { const f = fieldById(id); return f ? f.id : ""; };
  const compById = (id) => COMPANIONS.find((c) => c.id === id);
  const fmt = (d, o) => d.toLocaleDateString(LOCALE, o);
  const pretty = (d) => fmt(d, { day: "numeric", month: "long" });
  const fromISO = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const isISO = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && L.iso(fromISO(s)) === s;
  const longDate = (iso) => fmt(fromISO(iso), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const verseFor = (d) => VERSES[L.dayOfYear(d) % VERSES.length];
  const cssq = (s) => String(s).replace(/["\\]/g, "\\$&");
  const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

  function weekKey(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return t.getUTCFullYear() + "-W" + String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, "0");
  }
  function periodKey(cadence, d = new Date()) {
    if (cadence === "weekly") return weekKey(d);
    if (cadence === "monthly") return L.iso(d).slice(0, 7);
    if (cadence === "yearly") return String(d.getFullYear());
    return L.iso(d);
  }

  // Reads "1234.56", "1.234,56", "12,50" and "1,234.56". Money never has three decimals,
  // so a single separator followed by exactly three digits is read as a thousands mark.
  function parseNum(v) {
    let s = String(v == null ? "" : v).replace(/[^\d.,-]/g, "");
    const neg = s.startsWith("-"); s = s.replace(/-/g, "");
    const lastDot = s.lastIndexOf("."), lastComma = s.lastIndexOf(",");
    if (lastDot >= 0 && lastComma >= 0) {
      const dec = lastDot > lastComma ? "." : ",", grp = dec === "." ? "," : ".";
      s = s.split(grp).join(""); if (dec === ",") s = s.replace(",", ".");
    } else if (lastDot >= 0 || lastComma >= 0) {
      const sep = lastDot >= 0 ? "." : ",", parts = s.split(sep);
      if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0].length > 0)) s = parts.join("");
      else s = parts.join(".");
    }
    const n = parseFloat(s);
    return isFinite(n) ? (neg ? -n : n) : 0;
  }

  // Only ordinary web links are allowed out of the app.
  function safeURL(v) {
    let s = String(v == null ? "" : v).trim().slice(0, 500);
    if (!s) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
    try { const u = new URL(s); return (u.protocol === "https:" || u.protocol === "http:") && u.hostname ? u.href : ""; }
    catch (e) { return ""; }
  }
  function companionOf(r) {
    if (!r) return null;
    if (r.companion === "custom") {
      const url = safeURL(r.link); if (!url) return null;
      let host = "link"; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch (e) { /* keep the plain word */ }
      return { name: host, url, label: "Open " + host };
    }
    const c = compById(r.companion);
    return c ? { name: c.name, url: c.url, label: "Open in " + c.name } : null;
  }
  const outLink = (url, label, cls = "out") => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

  /* ───────── state ───────── */
  const CADENCES = ["daily", "weekly", "monthly", "yearly"];
  const CONFESSION = ["every two weeks", "monthly", "every two months", "each season"];
  const EXAMEN_KEYS = ["thanks", "alive", "tight", "wound", "limit", "tomorrow"]; // the line "for mercy" is never stored
  const FIELD_KEYS = ["receive", "bless", "spend", "ret", "act"];
  const UNSAFE = ["__proto__", "constructor", "prototype"];
  const STATES = IL.STATES_OF_LIFE.map((x) => x[0]);
  // The Icon Screen, one step at a time: each panel (p) and then what it shows (r).
  const ICO_STEPS = ["p1", "r1", "p2", "r2", "p3", "r3", "p4", "r4", "p5", "r5"];

  function blank() {
    const fields = {};
    FIELDS.forEach((f) => { fields[f.id] = { level: 0, receive: "", bless: "", spend: "", ret: "", act: "" }; });
    return {
      v: 1, fields, focus: null,
      rule: DEFAULT_RULE.map(([cadence, text, time, note, field]) => ({ id: uid(), cadence, text, time, note, field, done: null, companion: "", link: "", weekday: "" })),
      floor: ["Two minutes of prayer, morning and night", "Sunday Mass", "One honest conversation a week"],
      floorMode: false, floorDay: { date: "", done: [false, false, false] },
      church: { parish: "", confession: "monthly", ahead: "", beside: "", behind: "", shownTo: "", shownOn: "" },
      steward: { baptism: "", patron: "", stateOfLife: "", call: "", gifts: ["", "", ""] },
      // The Icon Screen: dated results, and the answers of a sitting in progress. Shadow answers are never here.
      icono: { results: [], draft: null },
      diary: {}, journal: {},
      treasury: { currency: "€", income: "", buckets: BUCKETS.map(([name, note, pct]) => ({ name, note, pct })), tx: [], rules: {}, goals: [], months: {} },
      // The accountability buddy: one person, an agreed rhythm, and private notes of the calls.
      buddy: { name: "", reach: "", rhythm: "fortnight", weekday: 4, time: "19:00", agreed: "", next: "", fields: [], since: "", log: [] },
      highlights: [], // the timeline of graces: { id, d, t, x, f, k }
      // The shape of an ordinary day, the person's own fixed commitments, and the first thing for a given date.
      day: { wake: "07:00", workStart: "09:00", workEnd: "17:30", bed: "22:30", workVaries: false, restDay: 0, fixed: [], first: {} },
      // The Guide: the date it was last finished, and the answers of an interview in progress.
      guide: { done: "", draft: null, made: [] }, // made: the practices the Guide itself put in the Rule
      prefs: { pdfVerse: true, pdfPhotos: true, region: "general", sundayFeasts: false, name: "", todayView: "list", icsFeasts: false, castle: true }, meta: { lastBackup: "", calStart: "", castleSeen: "" },
      stickers: {} // sticker id -> the date it was given. Small gifts, never scores.
    };
  }

  // Turns anything (an old save, a backup, a damaged file) into a well-formed state.
  // Unknown keys are dropped, wrong types are replaced by defaults. Used by load and by restore.
  function normalise(raw) {
    const base = blank();
    const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
    const str = (x, max = 4000) => (typeof x === "string" ? x.slice(0, max) : typeof x === "number" && isFinite(x) ? String(x) : "");
    const src = obj(raw);
    if (!Object.keys(src).length) return base;

    const sf = obj(src.fields);
    FIELDS.forEach((f) => {
      const r = obj(sf[f.id]), out = base.fields[f.id];
      const lvl = Math.round(Number(r.level)); out.level = lvl >= 0 && lvl <= 4 ? lvl : 0;
      FIELD_KEYS.forEach((k) => { out[k] = str(r[k]); });
    });
    // A save made with the twelve fields: each old field flows into its new one. The light keeps its brightest level; words are kept, not lost.
    Object.keys(IL.FIELD_ALIAS).forEach((old) => {
      const r = obj(sf[old]); if (!Object.keys(r).length) return;
      const out = base.fields[IL.FIELD_ALIAS[old]], lvl = Math.round(Number(r.level));
      if (lvl > out.level && lvl <= 4) out.level = lvl;
      FIELD_KEYS.forEach((k) => { const v = str(r[k]).trim(); if (v && !out[k].includes(v)) out[k] = (out[k] ? out[k] + "\n" : "") + v; });
    });

    const fo = obj(src.focus);
    base.focus = fieldById(fo.field) && isISO(fo.since) ? { field: canonField(fo.field), since: fo.since } : null;

    if (Array.isArray(src.rule)) {
      const seen = {};
      base.rule = src.rule.slice(0, 200).map((x) => {
        const r = obj(x), text = str(r.text, 300).trim(); if (!text) return null;
        let id = typeof r.id === "string" && /^[a-z0-9]{1,16}$/i.test(r.id) ? r.id : uid();
        while (seen[id]) id = uid(); seen[id] = true;
        const cadence = CADENCES.includes(r.cadence) ? r.cadence : "daily";
        const link = safeURL(r.link);
        const companion = r.companion === "custom" ? (link ? "custom" : "") : compById(r.companion) ? r.companion : "";
        return {
          id, cadence, text, time: typeof r.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? r.time : "",
          note: str(r.note, 300), field: canonField(r.field),
          done: typeof r.done === "string" && /^[0-9W-]{4,10}$/.test(r.done) ? r.done : null,
          companion, link: companion === "custom" ? link : "",
          weekday: cadence === "weekly" && Number.isInteger(r.weekday) && r.weekday >= 0 && r.weekday <= 6 ? r.weekday : ""
        };
      }).filter(Boolean);
    }

    if (Array.isArray(src.floor)) base.floor = [0, 1, 2].map((i) => str(src.floor[i], 300));
    base.floorMode = src.floorMode === true;
    const fd = obj(src.floorDay), done = Array.isArray(fd.done) ? fd.done : [];
    base.floorDay = { date: isISO(fd.date) ? fd.date : "", done: [0, 1, 2].map((i) => done[i] === true) };

    const ch = obj(src.church);
    Object.keys(base.church).forEach((k) => { base.church[k] = str(ch[k], 300); });
    if (!CONFESSION.includes(base.church.confession)) base.church.confession = "monthly";

    const st = obj(src.steward), sg = Array.isArray(st.gifts) ? st.gifts : [];
    base.steward = { baptism: isISO(st.baptism) && st.baptism <= todayISO() ? st.baptism : "", patron: str(st.patron, 120),
      stateOfLife: STATES.includes(st.stateOfLife) ? st.stateOfLife : "", call: str(st.call, 300), gifts: [0, 1, 2].map((i) => str(sg[i], 120)) };

    // Icon Screen results are checked one by one; a damaged one is dropped. One result for each date, the newest twelve.
    const ic = obj(src.icono), byDate = {};
    (Array.isArray(ic.results) ? ic.results : []).slice(-60).forEach((x) => { const r = icono.clean(x); if (r && isISO(r.date)) byDate[r.date] = r; });
    base.icono.results = Object.keys(byDate).sort().slice(-12).map((k) => byDate[k]);
    if (ic.draft && typeof ic.draft === "object" && !Array.isArray(ic.draft)) {
      const d = ic.draft, pick = (list, n, ok) => Array.from({ length: n }, (_, i) => (Array.isArray(list) && ok(list[i]) ? list[i] : null));
      base.icono.draft = {
        step: ICO_STEPS.includes(d.step) ? d.step : "p1",
        d: pick(d.d, ICONO.dwelling.questions.length, (v) => Number.isInteger(v) && v >= 0 && v <= 4),
        l: pick(d.l, ICONO.lamps.statements.length, (v) => Number.isInteger(v) && v >= 0 && v <= 3),
        s: (Array.isArray(d.s) ? d.s : []).filter((id, i, arr) => icono.SCENE_IDS.includes(id) && arr.indexOf(id) === i).slice(0, ICONO.icon.pick),
        t: pick(d.t, ICONO.threshold.questions.length, (v) => icono.REGISTER_IDS.includes(v)),
        vice: icono.VICE_IDS.includes(d.vice) ? d.vice : "" // present only when the person asked to keep it
      };
    }

    const di = obj(src.diary);
    Object.keys(di).filter(isISO).slice(-1500).forEach((k) => {
      const e = obj(di[k]), out = {};
      EXAMEN_KEYS.forEach((f) => { const v = str(e[f]); if (v) out[f] = v; });
      if (Object.keys(out).length) base.diary[k] = out;
    });

    const jo = obj(src.journal);
    const lines = (x, n) => { const o = {}, s = Array.isArray(x) ? x : obj(x); for (let i = 0; i < n; i++) { const v = str(s[i], 1000); if (v) o[i] = v; } return o; };
    // A day's photographs: at most ten, as { id, caption }. The pictures themselves are not here (js/photos.js).
    // An id belongs to one day only. A caption is one short line.
    const seenP = {}, photoList = (x) => (Array.isArray(x) ? x.slice(0, 200) : []).map((p) => {
      const o = obj(p); if (typeof o.id !== "string" || !PHOTO_ID.test(o.id) || seenP[o.id]) return null; seenP[o.id] = true;
      return { id: o.id, caption: str(o.caption, 600).replace(/\s+/g, " ").trim().slice(0, 120) };
    }).filter(Boolean).slice(0, PHOTO_MAX);
    Object.keys(jo).filter(isISO).slice(-1500).forEach((k) => {
      const e = obj(jo[k]), photos = photoList(e.photos);
      const out = { g: lines(e.g, 7), p: lines(e.p, 3), service: str(e.service, 1000), serviceDone: e.serviceDone === true, light: str(e.light), word: str(e.word, 1000) };
      if (photos.length) out.photos = photos;
      if (Object.keys(out.g).length || Object.keys(out.p).length || out.service || out.serviceDone || out.light || out.word || photos.length) base.journal[k] = out;
    });

    const tr = obj(src.treasury), tb = Array.isArray(tr.buckets) ? tr.buckets : [];
    if (typeof tr.currency === "string") base.treasury.currency = tr.currency.slice(0, 4);
    base.treasury.income = str(tr.income, 20);
    base.treasury.buckets.forEach((b, i) => { const x = obj(tb[i]); if (typeof x.pct === "number" || typeof x.pct === "string") b.pct = str(x.pct, 8); });
    // The ledger: whole cents, a valid date, a known place. A damaged line is dropped; ids are unique.
    const PL = IL.MONEY_PLACES, okId = (v) => typeof v === "string" && /^[a-z0-9]{1,16}$/i.test(v), seenT = {}, freshId = (v, seen) => { let id = okId(v) ? v : uid(); while (seen[id]) id = uid(); seen[id] = true; return id; };
    base.treasury.tx = (Array.isArray(tr.tx) ? tr.tx : []).slice(-8000).map((x) => {
      const o = obj(x), a = Math.round(Number(o.a)); if (!isISO(o.d) || !Number.isFinite(a) || !a || Math.abs(a) > 1e11) return null;
      return { id: freshId(o.id, seenT), d: o.d, a, t: str(o.t, 140).replace(/\s+/g, " ").trim() || "No description", c: PL.includes(o.c) ? o.c : "", s: o.s === "csv" ? "csv" : "hand" };
    }).filter(Boolean);
    const ru = obj(tr.rules); Object.keys(ru).filter((k) => k.length <= 60 && !UNSAFE.includes(k) && PL.includes(ru[k])).slice(-600).forEach((k) => { base.treasury.rules[k] = ru[k]; });
    const seenG = {}, cents = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 && n <= 1e11 ? n : 0; };
    base.treasury.goals = (Array.isArray(tr.goals) ? tr.goals : []).slice(0, 60).map((x) => {
      const o = obj(x), name = str(o.name, 80).trim(), target = cents(o.target); if (!name || !target) return null;
      return { id: freshId(o.id, seenG), name, kind: o.kind === "debt" ? "debt" : "save", target, have: cents(o.have), by: isISO(o.by) ? o.by : "", done: isISO(o.done) ? o.done : "" };
    }).filter(Boolean);
    const mo = obj(tr.months); Object.keys(mo).filter((k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k)).sort().slice(-240).forEach((k) => { const note = str(obj(mo[k]).note); if (note) base.treasury.months[k] = { note }; });

    const bu = obj(src.buddy), bd = base.buddy;
    bd.name = str(bu.name, 60).trim(); bd.reach = str(bu.reach, 80).trim(); bd.agreed = str(bu.agreed, 1000); bd.next = str(bu.next, 1000);
    bd.rhythm = IL.BUDDY.rhythms.some((r) => r[0] === bu.rhythm) ? bu.rhythm : "fortnight";
    bd.weekday = Number.isInteger(bu.weekday) && bu.weekday >= 0 && bu.weekday <= 6 ? bu.weekday : 4;
    bd.time = isTime(bu.time) ? bu.time : "19:00"; bd.since = isISO(bu.since) ? bu.since : "";
    bd.fields = (Array.isArray(bu.fields) ? bu.fields : []).map(canonField).filter((id, i, arr) => id && arr.indexOf(id) === i);
    const seenB = {}; bd.log = (Array.isArray(bu.log) ? bu.log : []).map((x) => { const o = obj(x); return isISO(o.d) ? { id: freshId(o.id, seenB), d: o.d, n: str(o.n, 2000) } : null; })
      .filter(Boolean).sort((a, b) => a.d.localeCompare(b.d)).slice(-300);

    const seenH = {};
    base.highlights = (Array.isArray(src.highlights) ? src.highlights : []).slice(-1000).map((x) => {
      const o = obj(x), t = str(o.t, 120).trim(); if (!t || !isISO(o.d)) return null;
      return { id: freshId(o.id, seenH), d: o.d, t, x: str(o.x, 1000), f: canonField(o.f), k: ["goal", "debt", "buddy"].includes(o.k) ? o.k : "" };
    }).filter(Boolean);

    const dy = obj(src.day), hhmm = (v, d) => (isTime(v) ? v : d), seenF = {}, old = L.iso(L.shift(new Date(), -7));
    base.day.wake = hhmm(dy.wake, "07:00"); base.day.bed = hhmm(dy.bed, "22:30");
    base.day.workStart = hhmm(dy.workStart, "09:00"); base.day.workEnd = hhmm(dy.workEnd, "17:30");
    base.day.workVaries = dy.workVaries === true;
    base.day.restDay = Number.isInteger(dy.restDay) && dy.restDay >= 0 && dy.restDay <= 6 ? dy.restDay : 0;
    // A commitment belongs to one date or to one weekday. One-off commitments older than a week are let go.
    base.day.fixed = (Array.isArray(dy.fixed) ? dy.fixed : []).slice(0, 200).map((x) => {
      const c = obj(x), title = str(c.title, 120).trim(); if (!title || !isTime(c.start)) return null;
      const weekly = Number.isInteger(c.weekday) && c.weekday >= 0 && c.weekday <= 6, date = !weekly && isISO(c.date) ? c.date : "";
      if (!weekly && (!date || date < old)) return null;
      let id = typeof c.id === "string" && /^[a-z0-9]{1,16}$/i.test(c.id) ? c.id : uid(); while (seenF[id]) id = uid(); seenF[id] = true;
      const end = isTime(c.end) && c.end > c.start ? c.end : c.start < "23:00" ? String(Number(c.start.slice(0, 2)) + 1).padStart(2, "0") + c.start.slice(2) : "23:59";
      return { id, title, start: c.start, end, date, weekday: weekly ? c.weekday : "" };
    }).filter(Boolean).slice(0, 60);
    const fi = obj(dy.first), yesterday = L.iso(L.shift(new Date(), -1));
    Object.keys(fi).filter((k) => isISO(k) && k >= yesterday).sort().slice(0, 4).forEach((k) => { const v = str(fi[k], 200); if (v) base.day.first[k] = v; });

    const gd = obj(src.guide);
    base.guide.done = isISO(gd.done) && gd.done <= todayISO() ? gd.done : "";
    base.guide.draft = GUIDE && gd.draft ? GUIDE.cleanDraft(gd.draft) : null;
    base.guide.made = (Array.isArray(gd.made) ? gd.made : []).filter((id, i, arr) => typeof id === "string" && arr.indexOf(id) === i && base.rule.some((r) => r.id === id)).slice(0, 40);

    const pf = obj(src.prefs); base.prefs.pdfVerse = pf.pdfVerse !== false; base.prefs.pdfPhotos = pf.pdfPhotos !== false;
    base.prefs.region = pf.region === "nl" ? "nl" : "general"; base.prefs.sundayFeasts = pf.sundayFeasts === true;
    base.prefs.name = str(pf.name, 60).trim(); base.prefs.todayView = pf.todayView === "day" ? "day" : "list"; base.prefs.icsFeasts = pf.icsFeasts === true; base.prefs.castle = pf.castle !== false;
    const stk = obj(src.stickers); IL.STICKERS.forEach((k) => { if (isISO(stk[k.id])) base.stickers[k.id] = stk[k.id]; });
    const mt = obj(src.meta); if (isISO(mt.castleSeen)) base.meta.castleSeen = mt.castleSeen;
    const me = obj(src.meta); base.meta.lastBackup = typeof me.lastBackup === "string" && !isNaN(Date.parse(me.lastBackup)) ? new Date(Date.parse(me.lastBackup)).toISOString() : "";
    base.meta.calStart = isISO(me.calStart) && me.calStart <= todayISO() ? me.calStart : "";
    return base;
  }

  let loadFailed = false, unreadable = null, stateRead = false; // stateRead: saved words were found, read and normalised
  function load() {
    let raw = null; stateRead = false;
    try { raw = localStorage.getItem(KEY); } catch (e) { return blank(); } // storage is blocked: the app still runs
    if (!raw) return blank();
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("shape");
      const read = normalise(data); stateRead = true; return read;
    } catch (e) { loadFailed = true; unreadable = raw; return blank(); } // start fresh; nothing is written until the user acts
  }
  let state = load();
  let saveTimer = null, storageOK = true, dirty = false, persistAsked = false;
  function writeNow() {
    clearTimeout(saveTimer); if (!dirty) return; dirty = false;
    try {
      if (unreadable != null) { try { localStorage.setItem(KEY + "-unreadable", unreadable); } catch (e) { /* no room for the old copy */ } unreadable = null; }
      localStorage.setItem(KEY, JSON.stringify(state)); storageOK = true;
      if (!persistAsked) { persistAsked = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* optional */ } }
    } catch (e) { if (storageOK) flash("Could not save on this device. Copy a backup from More."); storageOK = false; }
  }
  function save() { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(writeNow, 350); }
  // Never lose the last keystroke when the app is closed or put in the background.
  window.addEventListener("pagehide", writeNow);

  const ui = {
    tab: "today", sub: null, open: null, gild: null, toast: null, showPrayer: false, day: null, diaryView: "diary",
    printKind: "rule", printRange: "month", today: todayISO(), mem: {}, later: {}, confirmFocus: null, editRule: null, updated: false,
    cal: null, calView: "month", calDay: null, calFocus: null, calWeek: null,
    ai: { busy: "", msg: "", files: [], ctl: null },
    tre: "overview", treMonth: "", treFind: "", treUnplaced: false, imp: null, blog: false, bend: false, tlField: "all", tlTitle: "", tlDate: "", tlNewField: "",
    // The Icon Screen. The Shadow answers live here, in memory, and nowhere else.
    ico: { view: null, shadow: { a: [], vice: "", keep: false }, sitting: "", del: false }
  };
  const icoReset = () => { ui.ico = { view: null, shadow: { a: [], vice: "", keep: false }, sitting: "", del: false }; };

  function setPath(path, value) {
    if (path.startsWith("rule:")) {
      const [, id, key] = path.split(":");
      const r = state.rule.find((x) => x.id === id);
      if (r && key === "companion") { r.companion = value === "custom" || compById(value) ? value : ""; if (r.companion !== "custom") r.link = ""; }
      return;
    }
    const parts = path.split("."); if (parts.some((p) => UNSAFE.includes(p))) return;
    let o = state;
    for (let i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null || typeof o[parts[i]] !== "object") o[parts[i]] = {}; o = o[parts[i]]; }
    o[parts[parts.length - 1]] = value;
  }
  function flash(msg) {
    ui.toast = msg; const el = document.getElementById("toast");
    if (el) { el.textContent = msg; el.hidden = false; }
    clearTimeout(flash.t); flash.t = setTimeout(() => { ui.toast = null; const e2 = document.getElementById("toast"); if (e2) e2.hidden = true; }, 3200);
  }

  /* ───────── icons (simple line drawings) ───────── */
  const ICONS = {
    lily: "M12 20.5V9.2M12 9.2c0-2.9-2.4-4.8-4.8-4.8 0 2.9 1.9 4.8 4.8 4.8ZM12 9.2c0-2.9 2.4-4.8 4.8-4.8 0 2.9-1.9 4.8-4.8 4.8ZM12 9.2c-1.3-2.3-1.3-5 0-6.7 1.3 1.7 1.3 4.4 0 6.7ZM8.8 20.5h6.4",
    book: "M12 6.6c-1.9-1.5-4.3-1.9-6.6-1.5v12.4c2.3-.4 4.7 0 6.6 1.5 1.9-1.5 4.3-1.9 6.6-1.5V5.1c-2.3-.4-4.7 0-6.6 1.5ZM12 6.6v12.4",
    flame: "M12 20.5c3 0 5-2 5-4.7 0-3.4-2.8-4.5-2.8-7 0-1.2.5-2.2 1.1-2.9-3.8.7-6.6 3.4-6.6 6.9 0 1.3.5 2.3 1.1 3-1.3.2-2 1.2-2 2.3 0 1.5 1.7 2.4 4.2 2.4Z",
    heart: "M12 19.6S4.8 15 4.8 9.9C4.8 7.4 6.7 5.6 9 5.6c1.5 0 2.5.8 3 1.6.5-.8 1.5-1.6 3-1.6 2.3 0 4.2 1.8 4.2 4.3 0 5.1-7.2 9.7-7.2 9.7Z",
    calendar: "M5.5 5h13a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3.5 9.8h17M8 3.5v3M16 3.5v3",
    coin: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 7.2v9.6M9.6 9.8h4a1.8 1.8 0 0 1 0 3.6h-3.6a1.8 1.8 0 0 0 0 3.6h4",
    wheat: "M12 20.5V8M12 9.2C10.2 9.2 9 8 9 6.2c1.8 0 3 1.2 3 3Zm0 0c1.8 0 3-1.2 3-3-1.8 0-3 1.2-3 3ZM12 13.2c-1.8 0-3-1.2-3-3 1.8 0 3 1.2 3 3Zm0 0c1.8 0 3-1.2 3-3-1.8 0-3 1.2-3 3ZM12 17.2c-1.8 0-3-1.2-3-3 1.8 0 3 1.2 3 3Zm0 0c1.8 0 3-1.2 3-3-1.8 0-3 1.2-3 3Z",
    lamp: "M6.4 19h11.2l-1.5-6.4H7.9ZM9.6 12.6c0-1.6 1-2.5 2.4-2.5s2.4.9 2.4 2.5M12 10.1V7.8M12 5c.8.8.8 2 0 2.8-.8-.8-.8-2 0-2.8Z",
    leaf: "M5 19c-1.5-6 2.5-12.5 14-13.5C20 12 15.5 19.5 5 19ZM5 19c2.5-4.5 6-7.5 11-9.5",
    pen: "M5 19h3l9.3-9.3a2 2 0 0 0-2.8-2.8L5.2 16.2Z",
    star: "m12 3.6 2.2 6 6.3 1.5-5.2 3.3 1.4 6.4L12 17.2l-4.7 3.6 1.4-6.4L3.5 11l6.3-1.5Z",
    seeds: "M12 6c3.9 0 6.3 2.9 6.3 6.6S15.7 19.7 12 19.7s-6.3-3.3-6.3-7.1S8.1 6 12 6ZM12 6V3.7m0 2.3L10 4.5M12 6l2-1.5",
    scroll: "M6.5 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-11M6.5 4a2 2 0 0 0-2 2v1.6h4M8.5 9.5h7M8.5 13h7M8.5 16.5h4",
    grid: "M4 4h6.5v6.5H4ZM13.5 4H20v6.5h-6.5ZM4 13.5h6.5V20H4ZM13.5 13.5H20V20h-6.5Z",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    moon: "M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z",
    spark: "M12 3.5 13.6 8 18 9.6 13.6 11.2 12 15.7 10.4 11.2 6 9.6 10.4 8Z",
    cross: "M12 3.5v17M6 9.2h12",
    chev: "m9.5 6 6 6-6 6",
    trash: "M4.8 6.6h14.4M9.6 6.6V4.8h4.8v1.8M6.6 6.6l.9 12.6h9l.9-12.6",
    shield: "M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6Z",
    guide: "M5.2 5.5h13.6a1.7 1.7 0 0 1 1.7 1.7v7.6a1.7 1.7 0 0 1-1.7 1.7h-7.3L7.6 20v-3.5H5.2a1.7 1.7 0 0 1-1.7-1.7V7.2a1.7 1.7 0 0 1 1.7-1.7ZM8 9.6h8M8 12.6h5",
    send: "M4.5 12h13M12.5 6.5 18 12l-5.5 5.5",
    castle: "M5 20V9h3V6h2v3h4V6h2v3h3v11ZM9.5 20v-5h5v5M12 3.5v2.5M10.8 4.5h2.4",
    x: "M6 6l12 12M18 6 6 18",
    hands: "M8.5 11.5 6 9a1.6 1.6 0 0 1 2.3-2.3l3.7 3.7 3.7-3.7A1.6 1.6 0 0 1 18 9l-6 6-1.6-1.6M4 20l4-4M20 20l-4-4",
    line: "M7 4v16M7 6.5h.01M7 12h.01M7 17.5h.01M10.5 6.5H19M10.5 12H17M10.5 17.5H18",
    camera: "M5 8h2.6l1.5-2.3h5.8L16.4 8H19a1.7 1.7 0 0 1 1.7 1.7v7.6A1.7 1.7 0 0 1 19 19H5a1.7 1.7 0 0 1-1.7-1.7V9.7A1.7 1.7 0 0 1 5 8ZM12 16.4a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z"
  };
  const icon = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="${n === "more" ? 2.6 : 1.5}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n] || ICONS.spark}"/></svg>`;
  // Ring colours: every field takes the colour of its ring. Gold stays with the centre.
  const rc = (fieldId) => { const f = fieldById(fieldId); return f ? "rc-f" + f.n : ""; };
  const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const upper = (s) => esc(s.charAt(0).toUpperCase() + s.slice(1));
  // A field's badge (third argument) takes its ring colour; other badges stay blue or gold.
  const badge = (n, gold, fieldId) => `<span class="badge ${fieldId && rc(fieldId) ? rc(fieldId) : gold ? "gold" : ""}">${icon(n)}</span>`;
  const fname = (f) => `<span class="fname ${rc(f.id)}">${esc(f.name)}</span>`;
  const ringLegend = () => `<ul class="legend" aria-label="What the colours mean">${FIELDS.map((f) => `<li><i class="sw ${f.n === "0" ? "centre" : rc(f.id)}" aria-hidden="true"></i><span><b>${f.n} · ${esc(f.name)}</b></span></li>`).join("")}</ul>`;
  const ringSub = (R) => `<span class="ringsub"> · ${esc(R.sub)}</span>`;

  /* ───────── the rose window: the soul at the centre, seven petals around it ─────────
     One image for assistive technology. The same fields are an ordinary list on the Fields screen. */
  function roseLabel() {
    const lit = FIELDS.filter((f) => state.fields[f.id].level > 0);
    const F = state.focus ? fieldById(state.focus.field) : null;
    return "The fields, 0 to 7, drawn as a rose window: the soul at the centre, seven petals around it. " +
      (lit.length ? "Lit: " + lit.map((f) => f.name + ", " + LEVELS[state.fields[f.id].level].toLowerCase()).join("; ") + ". " : "No field is lit yet. ") +
      (lit.length && lit.length < FIELDS.length ? (FIELDS.length - lit.length) + " not yet begun. " : "") +
      (F ? "This season's field: " + F.name + "." : "");
  }
  function rose() {
    const pt = (r, deg) => { const a = (deg * Math.PI) / 180; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; };
    const petal = "M100 32C111 45 111 63 100 78C89 63 89 45 100 32Z";
    const ring = FIELDS.filter((f) => f.n !== "0"), soul = fieldById("soul"), soulLvl = state.fields.soul.level, soulFocus = state.focus && state.focus.field === "soul" ? 1 : 0;
    const petals = ring.map((f, i) => {
      const deg = (i * 360) / ring.length, lvl = state.fields[f.id].level, [nx, ny] = pt(78, deg);
      const focus = state.focus && state.focus.field === f.id ? 1 : 0;
      return `<g class="p ${rc(f.id)}" data-act="gofield" data-f="${esc(f.id)}" data-focus="${focus}">
        <g transform="rotate(${deg} 100 100)"><path class="petal-line" d="${petal}"/><path class="petal-fill" d="${petal}" style="opacity:${lvl / 4}"/></g>
        <text class="num" x="${nx.toFixed(1)}" y="${(ny + 3.2).toFixed(1)}" text-anchor="middle">${f.n}</text></g>`;
    }).join("");
    return `<div class="rosewrap"><svg class="rose" viewBox="0 0 200 200" role="img" aria-label="${esc(roseLabel())}">
      <circle class="ring" cx="100" cy="100" r="86"/>
      ${petals}<g class="p rc-f0" data-act="gofield" data-f="soul" data-focus="${soulFocus}"><circle class="halo" cx="100" cy="100" r="19" style="opacity:${0.12 + 0.2 * soulLvl}"/><circle class="core" cx="100" cy="100" r="10"/><text class="num" x="100" y="121.5" text-anchor="middle">${soul.n}</text></g></svg>${ringLegend()}</div>`;
  }

  /* ───────── shared pieces ───────── */
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekdayName = (r) => (r && r.cadence === "weekly" && Number.isInteger(r.weekday) ? WEEKDAYS[r.weekday] + "s" : "");
  const crisisNote = () => `<div class="pane quiet pad"><p>This app is not medical or pastoral care. If you are thinking of harming yourself, contact your doctor or a crisis line now.</p><p>In the Netherlands: 113 Suicide Prevention, call <a class="out inl" href="tel:113">113</a> or <a class="out inl" href="tel:08000113">0800-0113</a>, or <a class="out inl" href="https://www.113.nl/" target="_blank" rel="noopener noreferrer">113.nl</a>.</p><p style="margin:0">Elsewhere, call your local emergency number.</p></div>`;
  const prettyISO = (isoDate) => fmt(fromISO(isoDate), { day: "numeric", month: "long", year: "numeric" });

  // One way into the Rule for every practice, whoever asks: the Rule screen, a field, the Icon Screen, or IL.api.
  const CAD_ALIAS = { day: "daily", week: "weekly", month: "monthly", year: "yearly" };
  function addPractice(p) {
    const o = p && typeof p === "object" ? p : {};
    const text = String(o.title != null ? o.title : o.text != null ? o.text : "").trim().slice(0, 300); if (!text) return null;
    const cadence = CAD_ALIAS[o.cadence] || (CADENCES.includes(o.cadence) ? o.cadence : "daily");
    let link = o.companion === "custom" ? safeURL(o.link) : "";
    const companion = o.companion === "custom" ? (link ? "custom" : "") : compById(o.companion) ? o.companion : "";
    if (companion !== "custom") link = "";
    let wd = typeof o.weekday === "string" && o.weekday.trim() ? WEEKDAYS.findIndex((n) => n.toLowerCase() === o.weekday.trim().toLowerCase()) : typeof o.weekday === "number" ? o.weekday : -1;
    if (!(cadence === "weekly" && Number.isInteger(wd) && wd >= 0 && wd <= 6)) wd = "";
    const r = { id: uid(), cadence, text, time: typeof o.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time) ? o.time : "",
      note: typeof o.note === "string" ? o.note.slice(0, 300) : "", field: fieldById(o.field) ? o.field : "", done: null, companion, link, weekday: wd };
    state.rule.push(r); save(); return r;
  }
  // Replace part of the state the long way round: merge, normalise, save, draw again.
  function commit(patch) { state = normalise(Object.assign({}, state, patch)); save(); render(); }
  function keepRow(r, doneNow, act, extra) {
    const f = r.field ? fieldById(r.field) : null, c = companionOf(r);
    const btn = (cls) => `<button class="${cls} row keep" data-act="${act}" ${extra} aria-pressed="${doneNow ? "true" : "false"}">
      ${badge(f ? f.icon : "flame", false, f && f.id)}
      <span class="rowtext"><b>${esc(r.text)}</b><span>${[f ? fname(f) : "", weekdayName(r), esc(r.time), r.note && !(f && r.note === f.name) ? esc(r.note) : ""].filter(Boolean).join(" · ")}</span></span>
      <span class="ringc" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="rt" cx="18" cy="18" r="15"/><circle class="rp" cx="18" cy="18" r="15"/></svg>
      <svg class="tick" viewBox="0 0 24 24"><path d="m7 12.5 3.4 3.4L17 9"/></svg></span></button>`;
    if (!c) return btn("pane");
    return `<div class="pane keepwrap">${btn("")}<p class="keeplink">${outLink(c.url, c.label)}</p></div>`;
  }
  const idOf = (bind) => bind.replace(/[^a-z0-9]/gi, "-");
  const input = (bind, value, ph, label, cls = "", aria = "") => `<label class="fieldset">${label ? `<span class="lab">${esc(label)}</span>` : ""}<input class="in ${cls}" id="i-${esc(idOf(bind))}" data-bind="${esc(bind)}" value="${esc(value)}" placeholder="${esc(ph || "")}"${!label && aria ? ` aria-label="${esc(aria)}"` : ""}></label>`;
  const area = (bind, value, ph, label, rows = 2, aria = "") => `<label class="fieldset">${label ? `<span class="lab">${esc(label)}</span>` : ""}<textarea class="in" id="t-${esc(idOf(bind))}" rows="${rows}" data-bind="${esc(bind)}" placeholder="${esc(ph || "")}"${!label && aria ? ` aria-label="${esc(aria)}"` : ""}>${esc(value)}</textarea></label>`;
  const back = () => `<button class="back" data-act="back">${icon("chev", 16)} Back</button>`;
  const companionOptions = (sel) => `<option value="">No companion</option>${COMPANIONS.map((c) => `<option value="${esc(c.id)}" ${sel === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}<option value="custom" ${sel === "custom" ? "selected" : ""}>Another link</option>`;

  // The greater days ahead: solemnities, feasts of the Lord, and the days the seasons turn on.
  function upcomingFeasts(n) {
    const now = new Date(), t = todayISO();
    return L.feasts(now.getFullYear()).concat(L.feasts(now.getFullYear() + 1)).filter((x) => x.date >= t && (x.rank !== "feast" || x.lord)).slice(0, n);
  }
  const feastName = (u) => esc(L.shortName(u.name)) + (u.moved ? ` <span class="moved">(moved this year)</span>` : "");

  /* ───────── the day in the Church's year ───────── */
  // The calendar follows the saved setting: the general calendar, or the Netherlands.
  const useCalendar = () => L.use({ region: state.prefs.region, sunday: state.prefs.sundayFeasts });
  const litDay = (isoDate) => L.day(fromISO(isoDate));
  // Liturgical colour of the day: a small bead. White is drawn as a ring.
  const bead = (colour) => `<i class="lc lc-${esc(colour)}" aria-hidden="true"></i>`;
  // Rank is shown by weight: solemnity in bold small capitals, feast bold, memorial plain, optional memorial italic.
  const rankClass = (d) => (d.rank === "solemnity" || d.rank === "triduum" ? "rk-s" : d.rank === "feast" || d.rank === "commemoration" || d.major ? "rk-f" : d.rank === "memorial" ? "rk-m" : d.optional.length ? "rk-o" : d.rank === "sunday" ? "rk-sun" : "rk-w");
  const rankWords = (d) => (d.rank === "feast" && d.lord ? "Feast of the Lord" : d.rank === "commemoration" ? "Commemoration, ranked with the solemnities" : d.rankLabel) + (d.proper ? " (proper calendar)" : "");
  const dayLabel = (d) => `${longDate(d.iso)}: ${d.name}, ${rankWords(d).toLowerCase()}, ${d.colourLabel}` + (d.optional.length ? ". May also be kept: " + d.optional.map((o) => o.name).join("; ") : "");
  const dayLine = (isoDate) => { const d = litDay(isoDate); return `<span class="dayfeast">${bead(d.colour)}<span>${esc(L.lineText(d))}</span></span>`; };

  /* ───────── Today ───────── */
  function anchorHints(now) {
    const h = now.getHours(), key = h < 11 ? "morning" : h < 16 ? "midday" : "evening";
    const bits = (ANCHOR_HINTS[key] || []).map(([what, id]) => { const c = compById(id); return c ? `${esc(what)} in ${outLink(c.url, c.name, "out inl")}` : ""; }).filter(Boolean);
    if (!bits.length) return "";
    return `<p class="note hint">${{ morning: "This morning", midday: "At midday", evening: "This evening" }[key]}, if it helps: ${bits.join(", or ")}. <button class="link sm" data-act="sub" data-s="companions">About companions</button></p>`;
  }
  // How many years since Baptism, if today is the anniversary. 29 February is kept on the 28th in other years.
  function baptismYears(now) {
    const b = state.steward.baptism; if (!isISO(b)) return 0;
    const [y, m, d0] = b.split("-").map(Number), leap = new Date(now.getFullYear(), 1, 29).getMonth() === 1, d = m === 2 && d0 === 29 && !leap ? 28 : d0;
    return now.getMonth() + 1 === m && now.getDate() === d && now.getFullYear() > y ? now.getFullYear() - y : 0;
  }
  function Today() {
    const now = new Date(), d = todayISO(), S = L.SEASONS[L.seasonOn(now)];
    const v = verseFor(now);
    const started = state.focus || FIELDS.some((f) => state.fields[f.id].level > 0);
    const F = state.focus ? fieldById(state.focus.field) : null;
    let h = `<section class="stack">
      <div class="pane quiet verse"><h1 class="rub center"><span class="vh">Today, </span>${esc(fmt(now, { weekday: "long", day: "numeric", month: "long" }))}</h1>
        <p class="vtext">“${esc(v.t)}”</p><p class="vref">${esc(v.r)}</p></div>`;
    // Two ways to see today: the list of what to keep, or the day hour by hour. Floor mode shows only the floor.
    if (G && !state.floorMode) {
      h += `<div class="seg" id="today-seg" role="group" aria-label="How to see today">${[["list", "List", "what to keep"], ["day", "Day", "hour by hour"]].map(([k, t, e]) => `<button data-act="todayview" data-v="${k}" aria-pressed="${state.prefs.todayView === k}">${t}<em>${e}</em></button>`).join("")}</div>`;
      if (state.prefs.todayView === "day") return h + G.day() + `</section>`;
    }
    h += `<div class="pane quiet rosepane">${rose()}
        <div><span class="rub">Eight fields, one steward</span>
          <h2 class="h2">${F ? "This season: " + esc(F.name) : "Everything you hold, on one page"}</h2>
          <p class="sub">Each petal is a field, 1 to 7, with the soul at the centre as 0. A petal brightens as its practices are kept. It records practice. It does not measure grace or the state of your soul.</p>
          <p class="mt"><button class="link" data-act="tab" data-t="fields">Open the fields</button></p></div></div>`;

    if (!started && !ui.later.begin) {
      h += `<div class="pane lit pad"><span class="rub">Begin here</span><h2 class="h2">Three small steps</h2>
        <ol class="plain"><li><b>Pray first.</b> Ask to see what you have been given, and where you are being asked.</li>
        <li><b>Walk the fields, 0 to 7.</b> A quick, honest glance at each.</li>
        <li><b>Choose one field</b> for this season. Add nothing new in the other eleven. Their ordinary duties still hold.</li></ol>
        <div class="btnrow mt"><button class="gold-btn" data-act="sub" data-s="review">Walk the fields</button>
        <button class="pill gold" data-act="toggleprayer" aria-expanded="${ui.showPrayer ? "true" : "false"}">${ui.showPrayer ? "Hide the prayer" : "A prayer to begin"}</button>
        <button class="pill" data-act="later" data-k="begin">Later</button></div>
        ${ui.showPrayer ? `<p class="vtext sm">Lord, show me what you have given me, and where you are asking. Make me faithful in the field I have been avoiding. Amen.</p>` : ""}</div>`;
    }
    if (F) {
      const day = Math.max(1, L.daysBetween(fromISO(state.focus.since), now) + 1), r = state.fields[F.id];
      h += `<button class="pane row link-row field focus" data-act="gofield" data-f="${esc(F.id)}">${badge(F.icon, true, F.id)}
        <span class="rowtext"><b><span class="fnum ${rc(F.id)}">${F.n}</span> · ${esc(F.name)} · day ${day} of about ninety</b>
        <span>${r.spend ? "Spend: " + esc(r.spend) : "Write its four movements: receive, bless, spend, return."}</span>
        ${r.act ? `<span>Next act: ${esc(r.act)}</span>` : ""}</span>${icon("chev", 18)}</button>
        ${day >= 90 && !ui.later.season ? `<div class="pane lit pad"><span class="rub">The season is complete</span><p>Ninety days with one field. Give thanks, look again at the eight, and ask which field is next.</p><div class="btnrow"><button class="gold-btn" data-act="sub" data-s="review">Review the season</button><button class="pill" data-act="later" data-k="season">Later</button></div></div>` : ""}`;
    }

    const years = baptismYears(now);
    if (years) h += `<div class="pane lit pad" id="baptism-day"><span class="rub">The anniversary of your Baptism</span><h2 class="h2">${years === 1 ? "One year" : years + " years"} a temple of the Holy Spirit</h2>
      <p class="sub">On this day you were made a member of Christ. Give thanks, renew your promises, and light a candle if you can.${state.steward.patron ? " " + esc(state.steward.patron) + ", pray for us." : ""}</p></div>`;

    if (G && !state.floorMode) h += G.todayCard();
    const jt = jGet(d), nThanks = Object.values(jt.g || {}).filter(Boolean).length, nPh = pList(d).length;
    h += `<button class="pane row link-row" data-act="opendiary">${badge("pen", nThanks > 0)}<span class="rowtext"><b>Today's diary</b><span>${nThanks ? "Begun. Seven thanks, three prayers, one act of service." : "Seven thanks, three prayers, one act of service."}</span>${nPh ? `<span class="pline" id="today-photos">${icon("camera", 15)}${nPhotos(nPh)}</span>` : ""}</span>${icon("chev", 18)}</button>`;
    // A quiet invitation, until the Icon Screen has been taken once. Hidden in floor mode.
    if (!state.icono.results.length && !state.floorMode) { const dr = state.icono.draft, P = dr ? ICONO.panels[icoPanelOf(dr.step)] : null;
      h += `<button class="pane row link-row" id="today-icon" data-act="sub" data-s="icon">${badge("spark", false)}<span class="rowtext"><b>${dr ? "Go on with the Icon Screen" : "The Icon Screen"}</b><span>${dr ? "Your place is kept: Panel " + P.n + " of V, " + esc(P.name) + "." : "A mirror in five panels. About twenty minutes, once a year."}</span></span>${icon("chev", 18)}</button>`; }
    const bdue = buddyDue();
    if (bdue) h += `<button class="pane row link-row" data-act="sub" data-s="buddy">${badge("hands", false, "heart")}<span class="rowtext"><b>Your call with ${esc(state.buddy.name)}</b><span>${bdue === d ? "Due today" : "Due since " + esc(pretty(fromISO(bdue)))}${isTime(state.buddy.time) ? " · " + esc(state.buddy.time) : ""}</span></span>${icon("chev", 18)}</button>`;
    h += `<div class="pane pad switchrow"><div><b id="floor-lab">Floor mode</b><p class="note">For hard weeks. Today shows only your three floor lines. Nothing is counted against you.</p></div>
      <label class="switch"><input type="checkbox" id="floor-mode" data-toggle="floorMode" ${state.floorMode ? "checked" : ""} aria-labelledby="floor-lab"><span></span></label></div>`;

    if (state.floorMode) {
      if (state.floorDay.date !== d) state.floorDay = { date: d, done: [false, false, false] };
      h += `<div class="secrow"><h2 class="h2">Your floor</h2><button class="pill" data-act="tab" data-t="rule">Edit</button></div>`;
      h += state.floor.map((t, i) => t ? keepRow({ text: t, note: "", time: "" }, state.floorDay.done[i], "floorkeep", `data-i="${i}"`) : "").join("");
      h += `<p class="creed">The absence of feeling is not the absence of God.</p>`;
    } else {
      const daily = state.rule.filter((r) => r.cadence === "daily").sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
      h += `<div class="secrow"><h2 class="h2">Today</h2><button class="pill" data-act="tab" data-t="rule">Edit the Rule</button></div>`;
      h += daily.length ? daily.map((r) => keepRow(r, r.done === periodKey("daily"), "keep", `data-id="${esc(r.id)}"`)).join("") : `<p class="sub">No daily practices yet. Add one in your Rule.</p>`;
      h += anchorHints(now);
      const longer = state.rule.filter((r) => r.cadence !== "daily").sort((a, b) => CADENCES.indexOf(a.cadence) - CADENCES.indexOf(b.cadence));
      if (longer.length) {
        h += `<h2 class="h2 mt">This week, this month, this year</h2>`;
        h += longer.map((r) => keepRow(Object.assign({}, r, { note: [r.cadence, r.note].filter(Boolean).join(" · ") }), r.done === periodKey(r.cadence), "keep", `data-id="${esc(r.id)}"`)).join("");
      }
    }
    const up = upcomingFeasts(3);
    h += `<h2 class="h2 mt">The Church's year</h2><div class="pane pad">${up.map((u) => {
      const n = L.daysBetween(now, fromISO(u.date));
      return `<div class="fline"><span>${feastName(u)}</span><span class="fd">${n === 0 ? "today" : n === 1 ? "tomorrow" : esc(pretty(fromISO(u.date)))}</span></div>`;
    }).join("")}</div>
      <p class="creed">${esc(S.name)}. ${esc(S.asks)}</p></section>`;
    return h;
  }

  /* ───────── Fields ───────── */
  function focusControl(f) {
    const cur = state.focus ? fieldById(state.focus.field) : null;
    if (cur && cur.id === f.id) return `<span class="tag">This season's field</span>`;
    if (ui.confirmFocus === f.id && cur) return `<div class="confirm" role="group" aria-label="Change the season's field"><p>Change this season's field from ${esc(cur.name)} to ${esc(f.name)}? The ninety days begin again.</p>
      <div class="btnrow"><button class="gold-btn" data-act="focusyes" data-f="${esc(f.id)}">Yes, change it</button><button class="pill" data-act="focusno" data-f="${esc(f.id)}">Keep ${esc(cur.name)}</button></div></div>`;
    return "";
  }
  function fieldCard(f) {
    const r = state.fields[f.id], lvl = r.level, open = ui.open === f.id;
    const isFocus = state.focus && state.focus.field === f.id;
    let h = `<div class="pane field ${rc(f.id)} ${open ? "open" : ""} ${isFocus ? "focus" : ""} ${ui.gild === f.id ? "gilding" : ""}" id="field-${esc(f.id)}">
      <button class="row field-head" data-act="open" data-f="${esc(f.id)}" aria-expanded="${open}" aria-controls="fieldbody-${esc(f.id)}">
        <span class="lampwrap">${badge(f.icon, lvl > 0, f.id)}<svg class="lamp" viewBox="0 0 44 44" aria-hidden="true"><circle class="lt" cx="22" cy="22" r="20"/><circle class="lp" cx="22" cy="22" r="20" style="stroke-dashoffset:${125.6 - 125.6 * (lvl / 4)}"/></svg></span>
        <span class="rowtext"><b><span class="fnum">${f.n}</span> · ${esc(f.name)}</b><span>${LEVELS[lvl]}${isFocus ? " · this season's field" : ""}</span></span>
        <span class="chev">${icon("chev", 18)}</span></button>`;
    if (!open) return h + `</div>`;
    h += `<div class="field-body" id="fieldbody-${esc(f.id)}">
      <p class="sub">${esc(f.holds)}</p>
      <span class="rub">What it is for</span><p class="telos">${esc(f.end)}</p>
      <span class="rub">The disorder to watch for</span><p class="disorder">${esc(f.disorder)}</p>
      ${f.care ? `<p class="care">${esc(f.care)}</p>` : ""}
      <span class="rub">Examine</span><ul class="quest">${f.examine.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
      <span class="rub">The four movements</span>
      <div class="moves">${MOVES.map((m) => `<div class="move"><div class="mh"><b>${m.name}</b><em>${m.verb}</em></div><p>${esc(m.ask)}</p>
        <textarea class="in" rows="2" id="mv-${esc(f.id)}-${m.id}" data-bind="fields.${esc(f.id)}.${m.id}" placeholder="${esc(m.ph)}" aria-label="${m.name}: ${esc(f.name)}">${esc(r[m.id])}</textarea>
        ${m.id === "spend" ? `<div class="btnrow mt"><select class="in fix" id="cad-${esc(f.id)}" aria-label="How often" style="width:auto"><option value="daily">daily</option><option value="weekly" selected>weekly</option><option value="monthly">monthly</option></select><button class="pill gold" data-act="place" data-f="${esc(f.id)}">Place this in my Rule</button></div>` : ""}</div>`).join("")}</div>
      <span class="rub">The ladder</span>
      <ol class="ladder">${f.rungs.map((t, i) => `<li class="${i < lvl ? "done" : i === lvl ? "now" : ""}"><span class="rn">${i + 1}</span><span class="rt2">${esc(t)}</span>${i === lvl ? `<button class="pill gold" data-act="climb" data-f="${esc(f.id)}" aria-label="Kept: ${esc(t)}">Kept</button>` : ""}</li>`).join("")}</ol>
      <p class="note">A light records a practice kept. It does not measure grace or the state of your soul.</p>
      <p class="mastery"><span class="rub inl">Radiant looks like</span>${esc(f.radiant)}</p>
      ${area(`fields.${f.id}.act`, r.act, "Small, dated, possible this week.", "My one next act")}
      <div class="btnrow">${focusControl(f) || `<button class="gold-btn" data-act="focus" data-f="${esc(f.id)}">Make this my field for the season</button>`}</div>
      <blockquote class="quote">“${esc(f.verse.t)}”<cite>${esc(f.verse.r)} · Catechism ${esc(f.ccc)}</cite></blockquote>
    </div></div>`;
    return h;
  }
  function Fields() {
    const C = IL.CENTRE;
    return `<section class="stack"><h1 class="h1">The Fields, 0 to 7</h1>
      <p class="lede">The soul at the centre, and seven fields around it. God ordinarily asks about one field at a time.</p>
      ${ringLegend()}
      <p><button class="link" data-act="sub" data-s="model">How the model works</button></p>
      <div class="ringhead rc-f0"><span class="rub">${esc(C.says)} · 0</span><h2 class="h2"><i class="sw centre" aria-hidden="true"></i>${esc(C.name)}<span class="ringsub"> · ${esc(C.sub)}</span></h2><p class="sub">Christ is the lamp, and the soul is the sanctuary where he dwells. Every other field is lit from here.</p></div>
      ${fieldCard(fieldById("soul"))}
      ${RINGS.map((R) => `<div class="ringhead"><span class="rub">${R.says} · ${R.hours}</span><h2 class="h2">${R.name}${ringSub(R)}</h2><p class="sub">${esc(R.gloss)}</p></div>
        ${FIELDS.filter((f) => f.ring === R.id).map(fieldCard).join("")}`).join("")}</section>`;
  }

  /* ───────── Rule ───────── */
  // The steward: three threads through all twelve fields. What you are, the shape your life is given, what you bring.
  function stewardCard() {
    const S = state.steward, T = IL.THREADS, latest = icoLatest(), sum = latest ? icono.lampSummary(latest.lamps) : null;
    const head = (t) => `<h3 class="h3">${esc(t.name)}<span class="ringsub"> · ${esc(t.says)}</span></h3><p class="sub">${esc(t.text)}</p>`;
    const chips = latest ? latest.charisms.map((id) => ICONO.charisms.find((c) => c.id === id).name).concat(sum.awake.map((id) => ICONO.gifts.find((g) => g.id === id).name)) : [];
    return `<h2 class="h2 mt" id="steward">The steward</h2>
      <div class="pane pad steward"><p class="sub">Three threads run through all the fields. Write here what is true of you. All of it is optional.</p>
        <div class="thread">${head(T[0])}
          <div class="frow mt"><label class="fieldset"><span class="lab">The date of my Baptism</span><input class="in" type="date" id="st-baptism" data-bind="steward.baptism" value="${esc(isISO(S.baptism) ? S.baptism : "")}" max="${esc(todayISO())}"></label>
            ${input("steward.patron", S.patron, "e.g. St Willibrord", "My patron saint")}</div>
          <p class="note below">If you give the date, Today marks the anniversary each year, and your calendar file includes it.</p></div>
        <div class="thread">${head(T[1])}
          <div class="mt"><label class="fieldset"><span class="lab">My state of life</span><select class="in" id="st-state" data-bind="steward.stateOfLife">${IL.STATES_OF_LIFE.map(([v, l]) => `<option value="${esc(v)}" ${S.stateOfLife === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
            ${input("steward.call", S.call, "A sentence is enough", "My particular call, in my own words")}</div></div>
        <div class="thread">${head(T[2])}
          <div class="mt">${[0, 1, 2].map((i) => input(`steward.gifts.${i}`, S.gifts[i], i === 0 ? "A gift, in my own words" : "", `Gift ${i + 1}`)).join("")}</div>
          ${chips.length ? `<p class="lab">From the Icon Screen, ${esc(prettyISO(latest.date))}</p><p class="chips">${chips.map((c) => `<span class="tag">${esc(c)}</span>`).join("")}</p><p class="note">Provisional. Ask the people you have served.</p>` : `<p class="note">The Icon Screen can suggest where to look.</p>`}
          <button class="link" data-act="sub" data-s="icon">Open the Icon Screen</button></div>
        <p class="steward-line">${esc(IL.THREADS_LINE)}</p></div>`;
  }
  function Rule() {
    const group = (c, title) => {
      const rows = state.rule.filter((r) => r.cadence === c);
      return `<h2 class="h2 mt">${title}</h2>${rows.length ? `<div class="pane">${rows.map((r) => {
        const f = r.field ? fieldById(r.field) : null, comp = companionOf(r), edit = ui.editRule === r.id, id = esc(r.id);
        return `<div class="rulerow"><div class="row">${badge(f ? f.icon : "flame", false, f && f.id)}<span class="rowtext"><b>${esc(r.text)}</b><span>${[f ? fname(f) : "", weekdayName(r), esc(r.time), r.note && !(f && r.note === f.name) ? esc(r.note) : ""].filter(Boolean).join(" · ")}</span>${comp ? `<span class="withc">With ${esc(comp.name)}</span>` : ""}</span>
          <button class="icobtn" data-act="editrule" data-id="${id}" aria-expanded="${edit}" aria-label="Companion for ${esc(r.text)}">${icon("pen", 18)}</button><button class="icobtn" data-act="delrule" data-id="${id}" aria-label="Remove ${esc(r.text)}">${icon("trash", 18)}</button></div>
          ${edit ? `<div class="ruleedit"><label class="fieldset"><span class="lab">Companion app</span><select class="in" id="rc-${id}" data-bind="rule:${id}:companion" data-rerender="1">${companionOptions(r.companion)}</select></label>
            ${r.companion === "custom" ? `<label class="fieldset"><span class="lab">Link</span><input class="in" id="rl-${id}" type="url" inputmode="url" autocomplete="off" data-link="${id}" value="${esc(r.link)}" placeholder="https://"></label>` : ""}
            <p class="note">Today will show a small link beside this practice. The link opens the other app or its website.</p></div>` : ""}</div>`;
      }).join("")}</div>` : `<p class="sub">Nothing here yet.</p>`}`;
    };
    const c = state.church;
    return `<section class="stack"><h1 class="h1">Rule of Life</h1>
      <p class="lede">A trellis, not a cage. Small enough to keep in your worst week.</p>
      ${G ? `<button class="pane row link-row" id="rule-guide" data-act="sub" data-s="guide">${badge("guide", false)}<span class="rowtext"><b>${state.guide.done ? "Revisit the Guide" : "Build my Rule with the Guide"}</b><span>Plain questions, one at a time. It drafts, you decide.</span></span>${icon("chev", 18)}</button>` : ""}
      <div class="pane lit pad"><span class="rub">The floor</span><p class="sub">Three lines you will keep when everything else falls away. Decide them now, in a good hour.</p>
        <div class="mt">${[0, 1, 2].map((i) => input(`floor.${i}`, state.floor[i], "A line of your floor", `Line ${i + 1}`)).join("")}</div></div>
      ${group("daily", "Each day")}${group("weekly", "Each week")}${group("monthly", "Each month")}${group("yearly", "Each year")}
      <div class="pane pad mt"><span class="rub">Add a practice</span>
        <div class="frow"><input class="in" id="new-text" placeholder="What, exactly" aria-label="Practice" maxlength="300"><input class="in tm fix" id="new-time" type="time" aria-label="Time"></div>
        <div class="frow"><select class="in" id="new-cad" aria-label="How often">${CADENCES.map((k) => `<option value="${k}">${k}</option>`).join("")}</select>
          <select class="in" id="new-field" aria-label="Field">${FIELDS.map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</select></div>
        <div class="frow"><select class="in" id="new-comp" aria-label="Companion app">${companionOptions("")}</select>
          <input class="in" id="new-link" type="url" inputmode="url" autocomplete="off" placeholder="https://" aria-label="Link" hidden>
          <button class="gold-btn fix" data-act="addrule">Add</button></div>
        <p class="note">Give it a time and a place. One new practice at a time. A companion is optional: another app that gives you the prayer itself.</p></div>
      ${stewardCard()}
      <h2 class="h2 mt">In the Body</h2>
      <div class="pane pad"><p class="sub">No one is saved alone. Name the places and people that hold you.</p><div class="mt">
        ${input("church.parish", c.parish, "e.g. St Nicholas, Amsterdam", "My parish")}
        <label class="fieldset"><span class="lab">Confession</span><select class="in" id="conf" data-bind="church.confession">${CONFESSION.map((o) => `<option ${c.confession === o ? "selected" : ""}>${o}</option>`).join("")}</select></label>
        <p class="note below">Mortal sin needs the sacrament of Reconciliation, not a habit. If unsure, ask a confessor.</p>
        ${input("church.ahead", c.ahead, "A director, a confessor, an older witness", "Someone ahead of me")}
        ${input("church.beside", c.beside, "A friend who knows the truth and says it", "Someone beside me")}
        ${input("church.behind", c.behind, "Someone I am helping along", "Someone behind me")}
        <div class="frow">${input("church.shownTo", c.shownTo, "A rule written alone is a rumour", "I have shown this Rule to")}${input("church.shownOn", c.shownOn, "date", "On")}</div></div></div>
      <h2 class="h2 mt">The Church's own minimum</h2>
      <div class="pane pad"><p class="sub">The five precepts are the floor beneath every floor (Catechism 2041-2043).</p><ol class="plain mt">${PRECEPTS.map((p) => `<li>${esc(p)}</li>`).join("")}</ol></div>
      ${canSave() || !PREVIEW ? `<div class="btnrow mt">${canSave() ? `<button class="gold-btn" data-act="ics">Add my Rule to my calendar</button>` : ""}${PREVIEW ? "" : `<button class="pill gold" data-act="print">Print my Rule</button>`}</div>
        <p class="note">The calendar file opens in Apple Calendar, Google Calendar or Outlook. There is only one life, so use your one calendar.</p>${G ? `<p style="margin:0"><button class="link" data-act="sub" data-s="calendar">How it works, and what is in the file</button></p>` : ""}` : `<p class="note">In the full app you can add your Rule to your calendar and print it.</p>`}
      <p class="creed">I decided in a clear hour. Today I only keep the appointment.</p>
    </section>`;
  }

  /* ───────── Examen ───────── */
  function Examen() {
    const d = todayISO(), e = state.diary[d] || {};
    const past = Object.keys(state.diary).filter((k) => k !== d && isISO(k) && Object.values(state.diary[k]).some(Boolean)).sort().reverse().slice(0, 60);
    const box = (s, key, ph) => (key ? area(`diary.${d}.${key}`, e[key], ph, "", 2, s.name + ": " + String(ph || "").replace(/[.:]+$/, "")) : "");
    return `<section class="stack"><h1 class="h1">Evening Examen</h1>
      ${diarySeg()}
      <p class="lede">Five minutes. Gentle. This is medicine, not an audit. If a step distresses you, skip it.</p>
      <div class="pane pad">${EXAMEN.map((s, i) => `<div class="step"><h2 class="h3"><span class="n">${i + 1}</span>${esc(s.name)}</h2><p>${esc(s.text)}</p>
        ${box(s, s.field, s.ph)}
        ${s.mem ? `<label class="fieldset"><span class="lab">${esc(s.memLabel)}</span><textarea class="in" id="mem-${esc(s.mem)}" rows="2" data-mem="${esc(s.mem)}" placeholder="${esc(s.memPh)}" autocomplete="off">${esc(ui.mem[s.mem])}</textarea></label>
          <p class="note below">${esc(s.memNote)} <b>${esc(s.memSmall)}</b></p>` : ""}
        ${box(s, s.field2, s.ph2)}${box(s, s.field3, s.ph3)}</div>`).join("")}</div>
      <p class="note">What you write stays on this device. The line for mercy is not kept at all. The examen never replaces confession. Mortal sin needs the sacrament of Reconciliation.</p>
      ${past.length ? `<h2 class="h2 mt">Earlier evenings</h2><div class="pane pad">${past.map((k) => { const x = state.diary[k];
        return `<details class="entry"><summary>${esc(longDate(k))}</summary>
        ${[["Thanks", x.thanks], ["Alive", x.alive], ["Tight", x.tight], ["Wound", x.wound], ["Limit", x.limit], ["Tomorrow", x.tomorrow]].filter((p) => p[1]).map((p) => `<p><span class="rub inl">${p[0]}</span>${esc(p[1])}</p>`).join("")}</details>`; }).join("")}</div>` : ""}
    </section>`;
  }

  /* ───────── Diary: seven thanks, three prayers, one act of service ───────── */
  const diarySeg = () => `<div class="seg" role="group" aria-label="Diary or Examen">${[["diary", "Diary", "thanks, prayer, service"], ["examen", "Examen", "the evening review"]].map(([v, t, e]) => `<button data-act="diaryview" data-v="${v}" aria-pressed="${ui.diaryView === v}">${t}<em>${e}</em></button>`).join("")}</div>`;
  const jGet = (d) => state.journal[d] || {};
  const jHasText = (j) => !!(j && (Object.values(j.g || {}).some(Boolean) || Object.values(j.p || {}).some(Boolean) || j.service || j.light || j.word));
  const jHas = (j) => jHasText(j) || !!(j && Array.isArray(j.photos) && j.photos.length); // a day with only photographs is still a day
  const ROMAN7 = ["i", "ii", "iii", "iv", "v", "vi", "vii"];
  const viewDay = () => { const t = todayISO(); return ui.day && isISO(ui.day) && ui.day <= t ? ui.day : t; };
  const isEvening = () => new Date().getHours() >= 17;

  function Diary() {
    if (!state.stickers.diary && Object.keys(state.diary).some((k) => isISO(k) && Object.values(state.diary[k]).some((v) => typeof v === "string" ? v.trim() : v))) setTimeout(() => giveSticker("diary"), 400);
    if (ui.diaryView === "examen") return Examen();
    const t = todayISO(), d = viewDay(), j = jGet(d), g = j.g || {}, pr = j.p || {};
    const v = verseFor(fromISO(d));
    const yest = L.iso(L.shift(fromISO(d), -1)), yp = jGet(yest).p || {};
    const canCarry = !Object.values(pr).some(Boolean) && Object.values(yp).some(Boolean);
    const past = Object.keys(state.journal).filter((k) => k !== d && isISO(k) && jHas(state.journal[k])).sort().reverse().slice(0, 90);
    return `<section class="stack"><h1 class="h1">Diary</h1>
      ${diarySeg()}
      <p class="lede">Seven thanks, three prayers, one act of service. A few minutes, any time of day.</p>
      <div class="pane quiet pad datebar"><button class="pill" data-act="dayshift" data-n="-1" aria-label="The day before">Earlier</button>
        <b class="dayname">${esc(longDate(d))}</b>
        ${d === t ? `<span class="tag">Today</span>` : `<button class="pill gold" data-act="daytoday">Today</button>`}${dayLine(d)}</div>
      <div class="pane pad"><span class="rub">Receive</span><h2 class="h2">Seven things I am grateful for</h2>
        <p class="sub">Name them one by one. Small ones count. Gratitude is the plain recognition that this was not mine first.</p>
        <div class="mt">${ROMAN7.map((r, i) => `<div class="gline"><span class="gnum" aria-hidden="true">${r}</span><input class="in" id="g-${i}" data-bind="journal.${esc(d)}.g.${i}" value="${esc(g[i])}" placeholder="${i === 0 ? "Thank you for…" : ""}" aria-label="Gratitude ${i + 1} of 7" maxlength="1000"></div>`).join("")}</div></div>
      <div class="pane pad"><span class="rub">Ask</span><h2 class="h2">Three things I am praying for</h2>
        <p class="sub">A person, a need, a grace. Name them, and hand them over.</p>
        <div class="mt">${[0, 1, 2].map((i) => `<div class="gline"><span class="gnum" aria-hidden="true">${ROMAN7[i]}</span><input class="in" id="p-${i}" data-bind="journal.${esc(d)}.p.${i}" value="${esc(pr[i])}" placeholder="${i === 0 ? "Lord, I bring you…" : ""}" aria-label="Prayer intention ${i + 1} of 3" maxlength="1000"></div>`).join("")}</div>
        ${canCarry ? `<button class="pill gold" data-act="carry" data-d="${esc(d)}">Carry yesterday's three forward</button>` : ""}</div>
      <div class="pane pad"><span class="rub">Spend</span><h2 class="h2">One act of service</h2>
        <p class="sub">For whom, and what. Small, concrete, and unannounced.</p>
        <div class="mt">${input(`journal.${d}.service`, j.service, "Today I will…", "", "", "One act of service")}</div>
        <label class="check"><input type="checkbox" id="svc-done" data-check="journal.${esc(d)}.serviceDone" ${j.serviceDone ? "checked" : ""}><span>Done, and given back to God</span></label></div>
      <div class="pane pad"><span class="rub">Return</span><h2 class="h2">Where I saw light today</h2>
        ${area(`journal.${d}.light`, j.light, "A moment, a face, a sentence. Where God was near.", "", 2, "Where I saw light today")}
        ${input(`journal.${d}.word`, j.word, v.t, "A word I am carrying")}
        <p class="note">If the line is empty, the verse of the day is offered: ${esc(v.r)}.</p></div>
      ${PhotoCard(d, t)}
      <p class="handoff" id="handoff" ${d === t && isEvening() && jHas(j) ? "" : "hidden"}>Saved. When you are ready, <button class="link" data-act="diaryview" data-v="examen">go on to the evening Examen</button>.</p>
      <div class="pane lit pad"><span class="rub">Keep it</span><h2 class="h2">Save my diary as a PDF</h2>
        ${PREVIEW ? `<p class="sub">In the full app you can save your diary as a PDF, by day, week or month.</p>` : `<p class="sub">Choose what to include. In the window that opens, choose <b>Save as PDF</b> (on iPhone: Share, then Print, then pinch the preview open and share it).</p>
        <div class="btnrow mt"><select class="in fix" id="print-range" data-range="1" aria-label="What to include" style="width:auto">${[["day", "This day"], ["week", "The last seven days"], ["month", "The last thirty days"], ["all", "Everything"]].map(([k, l]) => `<option value="${k}" ${ui.printRange === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <button class="gold-btn" data-act="printdiary" data-d="${esc(d)}">Save as PDF</button></div>
        <label class="check mt"><input type="checkbox" id="pdf-verse" data-check="prefs.pdfVerse" ${state.prefs.pdfVerse ? "checked" : ""}><span>Where my word is empty, print the verse of the day</span></label>
        ${ph.ok === true ? `<label class="check"><input type="checkbox" id="pdf-photos" data-check="prefs.pdfPhotos" ${state.prefs.pdfPhotos ? "checked" : ""}><span>Include photographs</span></label>` : ""}`}
        <p class="note mt">Your diary stays on this device. Nothing is sent anywhere.</p></div>
      ${jHas(j) ? (ph.delDay ? `<div class="confirm" id="day-del" role="group" aria-label="Delete this day's page"><p>Delete the page of ${esc(longDate(d))}? Its thanks, prayers and service${pList(d).length ? ", and its " + (pList(d).length === 1 ? "photograph" : nPhotos(pList(d).length)) + "," : ""} are removed from this device. This cannot be undone.</p>
        <div class="btnrow"><button class="gold-btn" data-act="daydel2">Yes, delete it</button><button class="pill" data-act="daykeep">Keep it</button></div></div>` : `<button class="link quiet daydel" data-act="daydel1">Delete this day's page</button>`) : ""}
      ${past.length ? `<h2 class="h2 mt">Earlier days</h2><div class="pane pad">${past.map((k) => { const x = state.journal[k];
        return `<details class="entry"><summary>${esc(longDate(k))}${pMark((x.photos || []).length)}</summary>
          ${Object.values(x.g || {}).filter(Boolean).length ? `<p><span class="rub inl">Thanks</span>${Object.values(x.g).filter(Boolean).map(esc).join(" · ")}</p>` : ""}
          ${Object.values(x.p || {}).filter(Boolean).length ? `<p><span class="rub inl">Prayer</span>${Object.values(x.p).filter(Boolean).map(esc).join(" · ")}</p>` : ""}
          ${x.service ? `<p><span class="rub inl">Service</span>${esc(x.service)}${x.serviceDone ? " (done)" : ""}</p>` : ""}
          ${x.light ? `<p><span class="rub inl">Light</span>${esc(x.light)}</p>` : ""}
          <p><button class="link" data-act="dayopen" data-d="${esc(k)}">Open this day</button></p></details>`; }).join("")}</div>` : ""}
    </section>`;
  }

  /* ───────── Diary photographs: up to ten for each day ─────────
     The pictures are kept by js/photos.js, outside the saved state. Here are the card, the larger view, and what
     adding, moving and removing do. A picture is read from its store once for a screen and shown through an
     object URL. render() notes which pictures the screen uses and gives back the URLs of the rest. */
  const ph = {
    ok: PHOTOS ? null : false, // null: still finding out. false: this browser window cannot keep photographs.
    urls: {},                  // id → { rec, t, f } or { missing: true }, for the screen now shown
    need: {}, want: [], hold: false,
    busy: false, msg: "", open: null, opener: null, confirm: false, delDay: false, bk: null, restore: null
  };
  const pList = (d) => { const j = state.journal[d]; return j && Array.isArray(j.photos) ? j.photos : []; };
  const photoIds = (s) => Object.keys(s.journal).reduce((all, k) => all.concat((s.journal[k].photos || []).map((p) => p.id)), []);
  const nPhotos = (n) => (n === 1 ? "1 photograph" : n + " photographs");
  const pAlt = (p, i) => p.caption || "Photograph " + (i + 1) + " of the day";
  const pMark = (n) => (n ? `<span class="pmark">${icon("camera", 15)}<span class="vh">, </span>${n}<span class="vh"> ${n === 1 ? "photograph" : "photographs"}</span></span>` : "");
  const printsPhotos = () => ph.ok === true && state.prefs.pdfPhotos !== false;
  const focusOn = (el) => { if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } };

  // The address of one picture for the screen being drawn: the small one, or the full one. Empty until it has been read.
  function pUrl(id, full) {
    const lvl = full ? 2 : 1; if ((ph.need[id] || 0) < lvl) ph.need[id] = lvl;
    const c = ph.urls[id];
    if (!c) { if (!ph.want.includes(id)) ph.want.push(id); return ""; }
    if (c.missing) return "";
    if (full) return c.f || (c.f = URL.createObjectURL(c.rec.blob));
    return c.t || (c.t = URL.createObjectURL(c.rec.thumb instanceof Blob ? c.rec.thumb : c.rec.blob));
  }
  const pMissing = (id) => !!(ph.urls[id] && ph.urls[id].missing);
  function pEnsure(ids) {
    const todo = ids.filter((id) => !ph.urls[id]); if (!todo.length || !PHOTOS) return Promise.resolve();
    const take = (recs) => { todo.forEach((id, i) => { if (ph.urls[id]) return; const r = recs && recs[i]; ph.urls[id] = r && r.blob instanceof Blob ? { rec: r, t: "", f: "" } : { missing: true }; }); };
    return PHOTOS.getMany(todo).then(take, () => take(null));
  }
  const pRevoke = (c, full) => { if (!c) return; if (c.f) { URL.revokeObjectURL(c.f); c.f = ""; } if (!full && c.t) { URL.revokeObjectURL(c.t); c.t = ""; } };
  // After every draw: give back what the screen no longer shows, and read what it is still waiting for.
  function pTidy() {
    Object.keys(ph.urls).forEach((id) => { const lvl = ph.need[id] || 0, c = ph.urls[id];
      if (!lvl) { pRevoke(c); delete ph.urls[id]; } else if (lvl < 2) pRevoke(c, true); });
    if (ph.want.length) { const ids = ph.want; ph.want = []; pEnsure(ids).then(() => { if (!ph.hold) render(); }); }
  }
  const pForget = () => { Object.keys(ph.urls).forEach((id) => pRevoke(ph.urls[id])); ph.urls = {}; };

  function PhotoCard(d, t) {
    if (ph.ok === false) return `<p class="note center" id="photos-off">Photographs cannot be kept in this browser window.</p>`;
    if (ph.ok !== true) return "";
    const list = pList(d), n = list.length, full = n >= PHOTO_MAX;
    return `<div class="pane pad photos" id="photos"><span class="rub">Remember</span><h2 class="h2">Up to ten photographs of ${d === t ? "today" : "this day"}</h2>
        <p class="sub">What you saw ${d === t ? "today" : "that day"} that was good. They stay on this device.</p>
        ${n ? `<ul class="pgrid" aria-label="Photographs of this day">${list.map((p, i) => { const src = pUrl(p.id, false), alt = pAlt(p, i);
          return `<li class="ptile"><button class="pthumb" data-act="photoopen" data-id="${esc(p.id)}"><span class="vh">Open: </span>${src ? `<img src="${esc(src)}" alt="${esc(alt)}" draggable="false">` : pMissing(p.id) ? `<span class="pgone">${icon("camera", 20)}<span><span class="vh">${esc(alt)}. </span>Not on this device</span></span>` : `<span class="pwait"><span class="vh">${esc(alt)}</span></span>`}</button>${p.caption ? `<span class="pcap" aria-hidden="true">${esc(p.caption)}</span>` : ""}</li>`; }).join("")}</ul>` : ""}
        <div class="btnrow pbar"><button class="gold-btn" data-act="photoadd" ${full || ph.busy ? "disabled" : ""}>${ph.busy ? "One moment…" : full ? "Ten is the limit for a day" : "Add photographs"}</button><span class="pcount" id="photo-count">${n} of ${PHOTO_MAX}</span></div>
        <input type="file" id="photo-file" accept="image/*" multiple hidden tabindex="-1" aria-label="Choose photographs">
        <p class="pmsg" id="photo-msg" role="status">${esc(ph.msg)}</p>
        <p class="note">${n ? "Tap a photograph to see it larger, give it a caption, move it or remove it. " : ""}Photographs are made smaller and their location data is removed before they are saved.</p></div>`;
  }
  // The larger view, in a sheet over the Diary: the picture, its caption, the one before and the one after.
  function PhotoSheet() {
    if (!ph.open) return "";
    const list = ui.tab === "diary" && ui.diaryView === "diary" && ph.ok === true ? pList(viewDay()) : [], i = list.findIndex((p) => p.id === ph.open);
    if (i < 0) { ph.open = null; ph.opener = null; ph.confirm = false; return ""; }
    const p = list[i], src = pUrl(p.id, true), n = list.length, off = (x) => (x ? ` aria-disabled="true"` : "");
    return `<div class="sheet-back" data-act="photoclose" data-bg="1"></div>
      <div class="sheet pview" id="photoview" role="dialog" aria-modal="true" aria-labelledby="pv-title" tabindex="-1">
        <div class="sheet-top"><h2 class="rub" id="pv-title" aria-live="polite">Photograph ${i + 1} of ${n}</h2><button class="pill" data-act="photoclose">Close</button></div>
        <div class="pv-frame">${src ? `<img src="${esc(src)}" alt="${esc(pAlt(p, i))}" draggable="false">` : `<p class="note">${pMissing(p.id) ? "This photograph is not on this device." : "Opening…"}</p>`}</div>
        <label class="fieldset"><span class="lab">Caption</span><input class="in" id="pv-cap" data-pcap="${esc(p.id)}" value="${esc(p.caption)}" maxlength="120" placeholder="A few words, if you like" autocomplete="off"></label>
        <div class="btnrow pv-nav"><button class="pill" data-act="photostep" data-n="-1"${off(i === 0)}>Previous</button><button class="pill" data-act="photostep" data-n="1"${off(i === n - 1)}>Next</button></div>
        ${ph.confirm ? `<div class="confirm" role="group" aria-label="Remove this photograph"><p>Remove this photograph? It is deleted from this device.</p>
          <div class="btnrow"><button class="gold-btn" data-act="photoremove2">Yes, remove it</button><button class="pill" data-act="photokeep">Keep it</button></div></div>`
          : `<div class="btnrow pv-acts"><button class="pill" data-act="photomove" data-n="-1"${off(i === 0)}>Move earlier</button><button class="pill" data-act="photomove" data-n="1"${off(i === n - 1)}>Move later</button><button class="pill pv-rm" data-act="photoremove">Remove</button></div>`}
      </div>`;
  }
  // Draw again with the larger view open, and keep the focus inside it.
  function photoShow(sel) {
    render(); const v = document.getElementById("photoview"); if (!v) return;
    const el = sel ? v.querySelector(sel) : null;
    if (el) focusOn(el); else if (!v.contains(document.activeElement)) focusOn(v);
  }
  function photoClose() {
    if (!ph.open) return;
    const back = ph.opener; ph.open = null; ph.opener = null; ph.confirm = false; render();
    let el = null; try { el = back && root.querySelector(back.sel); } catch (e) { /* the opener is gone */ }
    focusOn(el || root.querySelector('[data-act="photoadd"]'));
  }
  // Escape closes; Tab stays inside; the arrow keys go to the one before and the one after.
  function photoKey(e) {
    const v = document.getElementById("photoview"); if (!v) return;
    if (e.key === "Escape") { e.preventDefault(); if (ph.confirm) acts.photokeep(); else photoClose(); return; }
    if (e.key === "Tab") {
      const f = v.querySelectorAll("button, input"), first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === v)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (!v.contains(a)) { e.preventDefault(); first.focus(); }
      return;
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !(e.target && e.target.tagName === "INPUT") && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); acts.photostep({ dataset: { n: e.key === "ArrowLeft" ? "-1" : "1" } }); }
  }
  document.addEventListener("keydown", (e) => { if (ph.open) photoKey(e); });

  // Takes the files in order until the day is full. Each is made smaller first. They are saved together or not at all.
  async function addPhotos(files, d) {
    if (!PHOTOS || ph.ok !== true || ph.busy || !files.length || !isISO(d)) return;
    const room = PHOTO_MAX - pList(d).length; if (room <= 0) return;
    ph.busy = true; ph.msg = files.length === 1 ? "Making the photograph smaller…" : "Making the photographs smaller…"; render();
    const made = []; let left = 0, unread = 0, other = 0;
    for (let i = 0; i < files.length; i++) {
      if (made.length >= room) { left = files.length - i; break; }
      if (!PHOTOS.looksLikeImage(files[i])) { other++; continue; }
      try { const r = await PHOTOS.process(files[i]); made.push({ id: PHOTOS.newId(), day: d, blob: r.blob, thumb: r.thumb, w: r.w, h: r.h, type: "image/jpeg", created: Date.now() }); }
      catch (e) { unread++; }
    }
    const say = []; let kept = [];
    if (made.length) {
      let stored = true;
      try { await PHOTOS.putAll(made); }
      catch (e) { stored = false; say.push(PHOTOS.isQuota(e) ? "There is no room left in this browser for more photographs. Nothing was added." : "The photographs could not be saved in this browser. Nothing was added."); }
      if (stored) {
        // The words are written at once, so that the list and the pictures never disagree for long.
        const j = state.journal[d] || (state.journal[d] = {}), cur = Array.isArray(j.photos) ? j.photos : [];
        kept = made.slice(0, Math.max(0, PHOTO_MAX - cur.length)); // another window may have added some meanwhile
        const extra = made.slice(kept.length); left += extra.length;
        if (kept.length) { j.photos = cur.concat(kept.map((m) => ({ id: m.id, caption: "" }))); dirty = true; writeNow(); }
        if (kept.length && !storageOK) { // the list could not be written: take the pictures back out
          if (cur.length) j.photos = cur; else delete j.photos;
          PHOTOS.remove(made.map((m) => m.id)).catch(() => {}); kept = [];
          say.push("Could not save on this device. Nothing was added.");
        } else {
          if (extra.length) PHOTOS.remove(extra.map((m) => m.id)).catch(() => {});
          kept.forEach((m) => { if (!ph.urls[m.id]) ph.urls[m.id] = { rec: m, t: "", f: "" }; });
          if (kept.length) say.push(nPhotos(kept.length) + " added.");
        }
      }
    }
    if (left) say.push((left === 1 ? "1 was" : left + " were") + " left out. Ten is the limit for a day.");
    if (unread) say.push(unread === 1 ? "This photograph could not be read. On an iPhone, choose it from the library and it is converted for you." : unread + " photographs could not be read. On an iPhone, choose them from the library and they are converted for you.");
    if (other) say.push(other === 1 ? "1 file is not a photograph and was left out." : other + " files are not photographs and were left out.");
    ph.busy = false; ph.msg = say.join(" "); render();
    // Said again a moment later into the line that is already on the page, so that a screen reader speaks it.
    const line = document.getElementById("photo-msg"), words = ph.msg;
    if (line && words) { line.textContent = ""; setTimeout(() => { const l = document.getElementById("photo-msg"); if (l && ph.msg === words) l.textContent = words; }, 80); }
  }
  function removePhoto() {
    const d = viewDay(), j = state.journal[d], l = j && Array.isArray(j.photos) ? j.photos : [], i = l.findIndex((p) => p.id === ph.open);
    if (i < 0) return photoClose();
    const id = l[i].id; l.splice(i, 1); if (!l.length) delete j.photos;
    dirty = true; writeNow();
    if (storageOK && PHOTOS) PHOTOS.remove([id]).catch(() => {}); // the picture goes only once the list is safely written
    ph.confirm = false; ph.msg = "";
    if (l.length) { ph.open = l[Math.min(i, l.length - 1)].id; photoShow(); focusOn(document.getElementById("photoview")); } else photoClose();
    flash("Photograph removed");
  }
  // On opening the app: pictures that no day names any more are removed. Only when the saved words were read
  // without trouble. A picture added in the last few minutes is left alone, in case another window is still writing its list.
  function sweepPhotos() {
    if (!PHOTOS || ph.ok !== true || !stateRead || loadFailed) return Promise.resolve(0);
    return PHOTOS.list().then((rows) => {
      if (!stateRead || loadFailed) return 0;
      const used = new Set(photoIds(state)), now = Date.now();
      const fresh = (r) => typeof r.created === "number" && r.created <= now + 60000 && now - r.created < 300000;
      const gone = rows.filter((r) => !used.has(r.id) && !fresh(r)).map((r) => r.id);
      return gone.length ? PHOTOS.remove(gone).then(() => gone.length) : 0;
    }).catch(() => 0);
  }
  const sizeWords = (bytes) => (bytes < 1048576 ? "Less than 1 MB" : "About " + Math.round(bytes / 1048576) + " MB");
  // One file: the words, and every photograph as text inside it.
  async function backupWithPhotos() {
    if (!PHOTOS || !ph.bk || ph.bk.busy || !canSave()) return;
    ph.bk.busy = true; render();
    try {
      const copy = JSON.parse(JSON.stringify(state)); copy.meta.lastBackup = new Date().toISOString();
      const parts = [JSON.stringify(copy).slice(0, -1) + ',"photographs":{']; let n = 0;
      for (const id of photoIds(state)) {
        const rec = await PHOTOS.get(id); if (!rec || !(rec.blob instanceof Blob)) continue;
        parts.push(new Blob([(n ? "," : "") + JSON.stringify(id) + ":" + JSON.stringify(await PHOTOS.toDataURL(rec.blob))])); n++;
      }
      parts.push("}}");
      const ok = await saveFile("illuminated-life-backup-with-photographs-" + todayISO() + ".json", new Blob(parts, { type: "application/json" }), "application/json");
      ph.bk = null; if (ok) markBackup(); render(); if (ok) flash("Backup saved, with " + nPhotos(n));
    } catch (e) { ph.bk = null; render(); flash("The backup could not be made. Nothing was changed."); }
  }

  function DiaryBook() {
    const d = viewDay(), span = { day: 0, week: 6, month: 29 }[ui.printRange];
    const from = span == null ? "0000" : L.iso(L.shift(fromISO(d), -span));
    const withPh = printsPhotos(), days = Object.keys(state.journal).filter((k) => isISO(k) && (withPh ? jHas : jHasText)(state.journal[k]) && (ui.printRange === "all" || (k >= from && k <= d))).sort();
    const list = (o) => Object.values(o || {}).filter(Boolean);
    // The day's photographs, after its words: two to a row, each with its caption beneath.
    const pics = (k) => { if (!withPh) return ""; const figs = pList(k).map((p, i) => { const src = pUrl(p.id, true); return src ? `<figure class="bphoto"><img src="${esc(src)}" alt="${esc(pAlt(p, i))}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>` : ""; }).join("");
      return figs ? `<div class="bphotos">${figs}</div>` : ""; };
    return `<div class="bp bcover"><p>A DIARY OF GRATITUDE</p><h1>Illuminated Life</h1><p><i>Be holy, for I am holy.</i></p><p><i>The beginning of eternal joy.</i></p><p><i>Receive, bless, spend, return.</i></p>
        <p>${days.length ? esc(days.length === 1 ? longDate(days[0]) : pretty(fromISO(days[0])) + " to " + longDate(days[days.length - 1])) : ""}</p></div>
      <div class="bp">${days.length ? days.map((k) => { const x = state.journal[k], vv = verseFor(fromISO(k));
        return `<div class="ba bday"><h2>${esc(longDate(k))}</h2><p class="blit">${esc(L.lineText(litDay(k)))}</p>
          ${list(x.g).length ? `<h3>I am grateful for</h3><ol>${list(x.g).map((v) => `<li>${esc(v)}</li>`).join("")}</ol>` : ""}
          ${list(x.p).length ? `<h3>I am praying for</h3><ul>${list(x.p).map((v) => `<li>${esc(v)}</li>`).join("")}</ul>` : ""}
          ${x.service ? `<h3>An act of service</h3><p>${esc(x.service)}${x.serviceDone ? " (done)" : ""}</p>` : ""}
          ${x.light ? `<h3>Where I saw light</h3><p>${esc(x.light)}</p>` : ""}
          ${x.word ? `<h3>A word I am carrying</h3><p><i>${esc(x.word)}</i></p>` : state.prefs.pdfVerse ? `<h3>The verse of the day</h3><p><i>${esc(vv.t)}</i> (${esc(vv.r)})</p>` : ""}</div>${pics(k)}`; }).join("") : "<p>No diary pages in this range yet.</p>"}</div>`;
  }

  /* ───────── More ───────── */
  const MORE = [
    ...(GUIDE ? [["guide", "The Guide", "Plain questions that build a first Rule and a plan for the day", "guide"]] : []),
    ["model", "The Steward's Model", "Lamp, temple, house, field. Eight fields, 0 to 7, four movements, six laws", "spark"],
    ["icon", "The Icon Screen", "A mirror in five panels: where you are, what you were given, what it is for", "lamp"],
    ["review", "Season review", "Walk the fields, 0 to 7, and choose one", "grid"],
    ["year", "The Church's year", "The whole calendar, day by day", "calendar"],
    ...(GUIDE ? [["calendar", "Into my calendar", "Hand your Rule to Apple, Google or Outlook as a file", "send"]] : []),
    ["treasury", "The Treasury", "Income, giving, spending and goals, with the theology of money", "coin"],
    ["healing", "Christian Healing", "The Church's teaching beside the research, with sources for both", "heart"],
    ["scan", "Scan · documents and wallet", "Bills, letters, receipts and warranties, made into a PDF and filed by album", "camera", "tab"],
    ["buddy", "The accountability buddy", "One person, an agreed rhythm, a reminder to call", "hands"],
    ["timeline", "The timeline of graces", "Highlights from every field, 0 to 7, on one line", "line"],
    ["prayers", "Prayers of the steward", "Morning, night, and the hard days", "flame"],
    ["stickers", "The sticker shelf", "Small gifts for firsts. Never scores", "star"],
    ["doorway", "A doorway, not a destination", "Six commitments to the Church, for a priest to read", "castle"],
    ["companions", "Companions", "Other Catholic apps that give you the prayers themselves", "star"],
    ["backup", "Keep my words safe", "Back up, restore, or erase what is on this device", "shield"],
    ["about", "About this app", "What it is, and what it must never become", "book"]
  ];
  const SUBS = { model: Model, icon: Icono, review: Review, year: Year, treasury: Treasury, buddy: Buddy, timeline: Timeline, prayers: Prayers, companions: Companions, backup: Backup, about: About, stickers: Stickers, doorway: Doorway, healing: Healing };
  if (GUIDE) { SUBS.guide = () => G.guide(); SUBS.calendar = () => G.calendar(); }
  function More() {
    if (!ui.sub || !SUBS[ui.sub]) return `<section class="stack"><h1 class="h1">More</h1><p class="lede">The model beneath the app, and the tools around it.</p>
      ${MORE.map(([id, t, s, ic, act]) => `<button class="pane row link-row" data-act="${act || "sub"}" data-s="${id}" data-t="${id}">${badge(ic, id === "model")}<span class="rowtext"><b>${t}</b><span>${s}</span></span>${icon("chev", 18)}</button>`).join("")}</section>`;
    return `<section class="stack">${back()}${SUBS[ui.sub]()}</section>`;
  }

  // The picture of the model: a small church. The lamp at its heart, the arch of the temple, the walls of the house, the furrows of the field.
  function churchPicture() {
    const sprout = (x, y) => `<path class="w" d="M${x} ${y}v-9M${x} ${y - 5}c-3.2-.6-4.6-2.6-4.6-5.2M${x} ${y - 5}c3.2-.6 4.6-2.6 4.6-5.2"/>`;
    return `<svg class="church" viewBox="0 0 320 236" role="img" aria-label="${esc(IL.PICTURE.alt)}">
      <path class="hf" d="M104 190V100l56-54 56 54v90Z"/>
      <path class="pf" d="M128 190v-62c0-22 16-34 32-46 16 12 32 24 32 46v62Z"/>
      <circle class="halo" cx="160" cy="112" r="24"/>
      <path class="w" d="M10 190h94M216 190h94"/>
      <path class="w" d="M150 191c-8 14-34 28-92 37M170 191c8 14 34 28 92 37M157 191c-2 12-8 26-18 39M163 191c2 12 8 26 18 39"/>
      <path class="w thin" d="M18 204c28-5 56-6 84-3M302 204c-28-5-56-6-84-3M10 219c22-5 44-7 64-7M310 219c-22-5-44-7-64-7"/>
      ${sprout(36, 190)}${sprout(62, 190)}${sprout(228, 190)}${sprout(246, 190)}
      <path class="h" d="M93 110.5 160 46l67 64.5M104 100v90M216 100v90M104 190h24M192 190h24"/>
      <path class="g" d="M160 46V25M153 32h14"/>
      <path class="p" d="M128 190v-62c0-22 16-34 32-46 16 12 32 24 32 46v62"/>
      <path class="g thin" d="M160 82v13M160 95l-7 20M160 95l7 20"/>
      <path class="g" d="M152 115h16c0 6-3.2 9.5-8 9.5s-8-3.5-8-9.5Z"/>
      <path class="flame" d="M160 113.5c3-3.2 2.6-6.8 0-10-2.6 3.2-3 6.8 0 10Z"/>
      <path class="g" d="M151 170v-17a9 9 0 0 1 18 0v17M160 154v10M156 158h8M141 170h38M146 170v20M174 170v20"/>
      <g class="lbl"><text class="tl-g" x="14" y="112">the lamp</text><path class="g thin" d="M66 108h68"/>
        <text class="tl-p" x="306" y="150" text-anchor="end">the temple</text><path class="p thin" d="M194 146h50"/>
        <text class="tl-h" x="14" y="66">the house</text><path class="h thin" d="M72 62h54l8 8"/>
        <text class="tl-w" x="306" y="183" text-anchor="end">the field</text></g>
    </svg>`;
  }
  function Model() {
    const P = IL.PICTURE, C = IL.CHRIST;
    return `<h1 class="h1">The Steward's Model</h1>
      <p class="lede">One Lord at the centre. One steward. Eight fields, numbered 0 to 7: the soul at the centre and seven around it, in three rings. In every field the same four movements.</p>
      <div class="pane quiet pad picture"><span class="rub center">The picture of the model</span><h2 class="h2 center">${esc(P.title)}</h2>
        ${churchPicture()}
        <p class="pictext">${esc(P.text)}</p>
        ${ringLegend()}
        <p class="note center">The Lamb is its lamp (${esc(IL.CENTRE.subRef)}), and field 0 is the sanctuary. ${RINGS.map((R) => upper(R.sub) + ": " + esc(R.subRef)).join(". ")}.</p></div>
      <div class="pane quiet rosepane">${rose()}<div><span class="rub">Read it from the centre</span><p class="sub">The same model, drawn as a rose window. 0 is the centre: the soul, where the lamp burns. 1 and 2 are the Person: what I am. 3 and 4 are the Household: what I keep. 5, 6 and 7 are the World: what I give. Each pane has its own colour, and a petal brightens as a practice is kept.</p></div></div>
      <h2 class="h2 mt">The centre</h2><div class="prose"><p>At the centre is not a goal or a best self. It is a Person. The servant who buried his talent said: I knew you to be a hard man, and I was afraid (Matthew 25:24-25). His failure began with a false picture of the master. Fear buries. Trust invests.</p></div>
      <h2 class="h2 mt">Christ at the centre</h2><p class="lede sm">${esc(C.intro)}</p>
      <div class="ccards">${C.cards.map((c) => `<div class="pane pad ccard"><h3 class="h3">${esc(c.title)}</h3>${c.caution ? `<p class="caution">${esc(c.caution)}</p>` : ""}<p>${esc(c.text)}</p><p class="vref">${esc(c.ref)}</p></div>`).join("")}</div>
      <h2 class="h2 mt">The centre and three rings</h2><div class="pane pad ringcard rc-f0"><span class="rub">${esc(IL.CENTRE.says)} · 0</span><h3 class="h3"><i class="sw centre" aria-hidden="true"></i>${esc(IL.CENTRE.name)}<span class="ringsub"> · ${esc(IL.CENTRE.sub)}</span></h3><p class="sub">Soul and Holiness. Not a field like the others: the place the light comes from. Everything else in this model is ordered to it.</p></div>${RINGS.map((R) => `<div class="pane pad ringcard"><span class="rub">${R.says} · ${R.hours}</span><h3 class="h3">${R.name}${ringSub(R)}</h3><p class="sub">${esc(R.gloss)}</p></div>`).join("")}
      <p class="note">The rings are an order of flow and not a ranking of worth. Inner serves outer.</p>
      <h2 class="h2 mt">Three threads through all the fields</h2>
      ${IL.THREADS.map((t) => `<div class="pane pad"><span class="rub">${esc(t.says)}</span><h3 class="h3">${esc(t.name)}</h3><p class="sub">${esc(t.text)}</p></div>`).join("")}
      <p class="steward-line">${esc(IL.THREADS_LINE)}</p>
      <p><button class="link" data-act="gosteward">Write yours on the steward card</button></p>
      <h2 class="h2 mt">Four movements</h2><div class="prose"><p>They echo what the Lord did with bread: he took, blessed, broke and gave (Matthew 26:26). By baptism you share in Christ's priesthood, and your work, prayer, family life and rest become an offering joined to his (Catechism 901; Romans 12:1).</p></div>
      <div class="moves">${MOVES.map((m) => `<div class="move"><div class="mh"><b>${m.name}</b><em>${m.verb}</em></div><p>${esc(m.ask)}</p><p class="note">${esc(m.prayer)}</p></div>`).join("")}</div>
      <h2 class="h2 mt">Six laws</h2><div class="pane pad"><ol class="laws">${LAWS.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join("")}</ol></div>
      <h2 class="h2 mt">What the lamps do not show</h2><div class="pane lit pad prose"><p>A lit petal records a practice kept. It does not measure grace, and no one can read the state of their soul from a chart (Catechism 2005). Grave sin breaks communion with God, and what restores it is not a habit but the sacrament of Reconciliation.</p><p>The church, the rings, the movements and the rose are this app's way of arranging what the Church teaches. They are aids to memory, not doctrines.</p></div>`;
  }

  function Review() {
    return `<h1 class="h1">Season review</h1><p class="lede">A glance, not a verdict. Be quick and honest, then choose one field.</p>
      <div class="pane pad">${FIELDS.map((f) => { const lvl = state.fields[f.id].level, isF = state.focus && state.focus.field === f.id, id = esc(f.id);
        return `<div class="reviewrow"><span class="nm"><b><span class="fnum ${rc(f.id)}">${f.n}</span> · ${esc(f.name)}</b><span id="lv-${id}">${LEVELS[lvl]}</span></span>
          <span class="dots5" role="group" aria-label="${esc(f.name)}: light">${[1, 2, 3, 4].map((n) => `<button data-act="setlevel" data-f="${id}" data-l="${n}" aria-pressed="${lvl >= n}" aria-label="${esc(f.name)}: ${LEVELS[n]}"></button>`).join("")}</span>
          <button class="pill ${isF ? "gold" : ""}" data-act="focus" data-f="${id}" aria-pressed="${isF ? "true" : "false"}" aria-label="${isF ? esc(f.name) + " is this season's field" : "Choose " + esc(f.name) + " for this season"}">${isF ? "This season" : "Choose"}</button>
          ${!isF && ui.confirmFocus === f.id ? focusControl(f) : ""}</div>`; }).join("")}</div>
      <p class="note">Tap a lit dot again to dim it. Usually the field to choose is the dimmest one, or the one you skimmed. Choose one. Add nothing new in the other eleven. Their ordinary duties still hold.</p>
      <p class="note">The lights record practices kept. They do not measure grace or the state of your soul.</p>
      <p class="creed">Master, make me faithful in the field I have been avoiding.</p>`;
  }

  /* ───────── The Church's year: month, week, and the days ahead ───────── */
  const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => fmt(new Date(2024, i, 1), { month: "long" }));
  const DOW = [["Mo", "Monday"], ["Tu", "Tuesday"], ["We", "Wednesday"], ["Th", "Thursday"], ["Fr", "Friday"], ["Sa", "Saturday"], ["Su", "Sunday"]];
  const calMonth = () => { if (!ui.cal) { const n = new Date(); ui.cal = { y: n.getFullYear(), m: n.getMonth() }; } return ui.cal; };
  const mondayOf = (d) => L.shift(d, -((d.getDay() + 6) % 7));
  const dayRow = (d, t, withDate) => `<button class="drow ${d.iso === t ? "today" : ""}" data-act="calday" data-d="${d.iso}" aria-label="${esc(dayLabel(d))}${d.iso === t ? " (today)" : ""}">
      <span class="dd" aria-hidden="true"><b>${d.date.getDate()}</b>${esc(withDate ? fmt(d.date, { month: "short" }) : fmt(d.date, { weekday: "short" }))}</span>${bead(d.colour)}
      <span class="dn"><span class="${rankClass(d).replace("rk-o", "rk-w")}">${esc(d.name)}</span>${d.moved ? ` <span class="moved">(moved this year)</span>` : ""}
      ${d.optional.length ? `<span class="rk-o dopt">${d.optional.map((o) => esc(o.name)).join(" · ")}</span>` : ""}</span></button>`;

  function CalendarMonth(t) {
    const { y, m } = calMonth(), days = L.year(y).days.filter((d) => d.date.getMonth() === m);
    const lead = (days[0].date.getDay() + 6) % 7, cells = Array(lead).fill(null).concat(days);
    while (cells.length % 7) cells.push(null);
    const inMonth = (isoDate) => isoDate && isoDate.slice(0, 7) === days[0].iso.slice(0, 7);
    const focus = inMonth(ui.calFocus) ? ui.calFocus : inMonth(t) ? t : days[0].iso;
    const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    const greater = days.filter((d) => d.rank !== "weekday" && d.rank !== "sunday" || d.major);
    return `<div class="pane calpane">
        <div class="calnav"><button class="pill" data-act="calshift" data-n="-1" aria-label="The month before">Earlier</button>
          <h2 class="calmonth" id="cal-title" aria-live="polite">${esc(MONTH_NAMES[m])} ${y}</h2>
          <button class="pill" data-act="calshift" data-n="1" aria-label="The month after">Later</button></div>
        <div class="cal" role="grid" aria-labelledby="cal-title">
          <div class="calrow calhead" role="row">${DOW.map(([s, l]) => `<span role="columnheader" aria-label="${l}">${s}</span>`).join("")}</div>
          ${rows.map((r) => `<div class="calrow" role="row">${r.map((d) => (d ? `<span role="gridcell"><button class="calday ${rankClass(d)} ${d.iso === t ? "today" : ""} ${d.iso === ui.calFocus ? "sel" : ""}" data-act="calday" data-d="${d.iso}" tabindex="${d.iso === focus ? 0 : -1}" aria-label="${esc(dayLabel(d))}${d.iso === t ? " (today)" : ""}"><b>${d.date.getDate()}</b>${bead(d.colour)}</button></span>` : `<span role="gridcell" class="calblank"></span>`)).join("")}</div>`).join("")}
        </div>
        <div class="calfoot"><button class="pill gold" data-act="caltoday">Today</button>
          <select class="in" id="cal-jump" aria-label="Jump to a principal feast of ${y}"><option value="">Jump to a feast of ${y}…</option>${L.principal(y).map((f) => `<option value="${f.date}">${esc(f.name)} · ${esc(fmt(fromISO(f.date), { day: "numeric", month: "short" }))}</option>`).join("")}</select></div>
      </div>
      <div class="legend-lit" role="group" aria-label="Key"><span class="lk"><b>Liturgical colour of the day</b></span>
        ${[["white", "white"], ["red", "red"], ["green", "green"], ["violet", "violet"], ["rose", "rose"]].map(([c, l]) => `<span class="lk">${bead(c)}${l}</span>`).join("")}
        <span class="lk wide"><span class="rk-s">Solemnity</span> · <span class="rk-f">Feast</span> · <span class="rk-m">Memorial</span> · <span class="rk-o">Optional memorial</span></span></div>
      ${greater.length ? `<h2 class="h2 mt">The greater days of ${esc(MONTH_NAMES[m])}</h2><div class="pane dlist">${greater.map((d) => dayRow(d, t, false)).join("")}</div>` : ""}`;
  }
  function CalendarWeek(t) {
    const start = mondayOf(fromISO(ui.calWeek && isISO(ui.calWeek) ? ui.calWeek : t)), days = [0, 1, 2, 3, 4, 5, 6].map((i) => L.day(L.shift(start, i)));
    const thisWeek = L.iso(mondayOf(fromISO(t))) === days[0].iso;
    return `<div class="pane calpane"><div class="calnav"><button class="pill" data-act="weekshift" data-n="-7" aria-label="The week before">Earlier</button>
        <h2 class="calmonth" aria-live="polite">${thisWeek ? "This week" : esc(pretty(days[0].date)) + " to " + esc(pretty(days[6].date))}</h2>
        <button class="pill" data-act="weekshift" data-n="7" aria-label="The week after">Later</button></div>
      <div class="dlist">${days.map((d) => dayRow(d, t, false)).join("")}</div>
      ${thisWeek ? "" : `<div class="calfoot"><button class="pill gold" data-act="caltoday">This week</button></div>`}</div>`;
  }
  function CalendarAhead(t) {
    const now = new Date(), y = now.getFullYear();
    const list = L.year(y).days.concat(L.year(y + 1).days).filter((d) => d.iso >= t && (d.rank === "solemnity" && !/Octave of Easter/.test(d.name) || d.rank === "triduum" || d.rank === "commemoration" || d.major || (d.rank === "feast" && d.lord))).slice(0, 18);
    return `<div class="pane dlist">${list.map((d) => dayRow(d, t, true)).join("")}</div>
      <p class="note">Solemnities, feasts of the Lord, and the days the seasons turn on. A day marked as moved is kept on another date this year, because a Sunday of Advent, Lent or Easter, Holy Week or the Easter Octave takes its place.</p>`;
  }
  function Year() {
    const t = todayISO(), d = litDay(t), S = L.SEASONS[d.season], nl = state.prefs.region === "nl";
    const view = ui.calView === "week" ? CalendarWeek(t) : ui.calView === "ahead" ? CalendarAhead(t) : CalendarMonth(t);
    return `<h1 class="h1">The Church's year</h1>
      <div class="pane lit pad"><span class="rub">Today · ${esc(S.name)}</span>
        <h2 class="h2 litname">${bead(d.colour)}<span>${esc(d.name)}</span></h2>
        <p class="sub">${esc(rankWords(d))} · ${esc(d.colourLabel)}${d.name !== d.weekday && !d.inPlaceOf ? " · " + esc(d.weekdayShort) : ""}</p>
        <p class="mt">${esc(S.asks)}</p>${S.more ? `<p>${esc(S.more)}</p>` : ""}
        <p><button class="link" data-act="calday" data-d="${t}">About today</button></p></div>
      <div class="seg three" role="group" aria-label="How to see the calendar">${[["month", "Month", "every day"], ["week", "This week", "day by day"], ["ahead", "Ahead", "the feasts"]].map(([v, l, e]) => `<button data-act="calview" data-v="${v}" aria-pressed="${ui.calView === v}">${l}<em>${e}</em></button>`).join("")}</div>
      ${view}
      <div class="pane pad"><span class="rub">Which calendar</span>
        <label class="fieldset"><span class="lab">Calendar</span><select class="in" id="cal-region">${Object.keys(L.REGIONS).map((k) => `<option value="${k}" ${state.prefs.region === k ? "selected" : ""}>${esc(L.REGIONS[k])}</option>`).join("")}</select></label>
        ${nl ? `<p class="note">Netherlands: the Epiphany on the Sunday between 2 and 8 January, the Ascension on its Thursday, Corpus Christi on the Sunday, St Willibrord on 7 November, and the national feasts as far as we could establish them. The days of your own diocese are not included.</p>`
          : `<div class="switchrow"><span id="sun-lab">Epiphany, Ascension and Corpus Christi on Sunday<span class="note" style="display:block">As in many countries. Off: 6 January, and the two Thursdays.</span></span>
            <label class="switch"><input type="checkbox" id="sun-feasts" data-toggle="sundayFeasts" ${state.prefs.sundayFeasts ? "checked" : ""} aria-labelledby="sun-lab"><span></span></label></div>`}
        <p class="note calnote">Holy days of obligation differ from country to country. Beyond Sundays, check your diocese.</p></div>
      <p class="note">This is the General Roman Calendar as best we can compute it. Your diocese, country or religious order has its own proper calendar, which takes precedence. For the readings of the day, open a companion app such as Laudate. <button class="link sm" data-act="sub" data-s="companions">See the companions</button></p>`;
  }
  // The detail of one day, in a sheet over the calendar.
  function DaySheet() {
    if (!ui.calDay || !isISO(ui.calDay)) return "";
    const d = litDay(ui.calDay), own = d.name !== d.weekday;
    const row = (k, v) => (v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "");
    const week = d.season === "triduum" ? "The Paschal Triduum" : d.seasonName.replace(/^the /, "") + (d.week ? ", week " + d.week : "");
    return `<div class="sheet-back" data-act="calclose"></div>
      <div class="sheet" id="daysheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">
        <div class="sheet-top"><span class="rub">${esc(longDate(d.iso))}</span><button class="pill" data-act="calclose">Close</button></div>
        <h2 class="h2 litname" id="sheet-title">${bead(d.colour)}<span class="${rankClass(d) === "rk-s" ? "rk-s" : ""}">${esc(d.name)}</span></h2>
        <p class="sub">${esc(rankWords(d))} · liturgical colour: ${esc(d.colourLabel)}</p>
        ${d.moved ? `<p class="sheet-note">Moved this year from ${esc(pretty(fromISO(d.moved.from)))}, where a higher day takes its place.</p>` : ""}
        ${d.away.map((a) => `<p class="sheet-note">${esc(a.name)} is moved this year to ${esc(pretty(fromISO(a.to)))}.</p>`).join("")}
        ${d.inPlaceOf ? `<p class="sheet-note">Kept in place of the ${esc(d.inPlaceOf)}.</p>` : ""}
        ${d.note ? `<p class="sheet-note">${esc(d.note)}</p>` : ""}
        <dl class="facts">${row("Season", esc(week))}${own && !d.inPlaceOf ? row("Weekday", esc(d.weekday)) : ""}
          ${row("Sunday cycle", "Year " + d.sundayCycle)}${d.season === "ordinary" ? row("Weekday cycle", "Year " + d.weekdayCycle) : ""}${row("Psalter", "Week " + d.psalterWeek)}</dl>
        ${d.optional.length ? `<h3 class="rub">${d.optional[0].commemoration ? "May be commemorated" : "May also be kept"}</h3><ul class="optlist">${d.optional.map((o) => `<li>${bead(o.colour)}<span class="rk-o">${esc(o.name)}</span><span class="note">${o.commemoration ? (o.memorial ? "memorial, kept as a commemoration in this season" : "optional memorial, as a commemoration") : "optional memorial · " + esc(o.colour)}</span></li>`).join("")}</ul>` : ""}
        ${d.omitted.length ? `<p class="note">Not kept this year, because today ranks higher: ${d.omitted.map(esc).join("; ")}.</p>` : ""}
        <div class="btnrow mt"><button class="pill" data-act="calstep" data-n="-1">The day before</button><button class="pill" data-act="calstep" data-n="1">The day after</button></div>
        <p class="note">Your diocese, country or order may keep this day differently. For the readings, open a companion such as Laudate.</p>
      </div>`;
  }

  function bucketAmount(b) { return (parseNum(state.treasury.income) * parseNum(b.pct)) / 100; }
  const money = (n) => esc(state.treasury.currency) + (Math.round(n * 100) / 100).toLocaleString(LOCALE, { maximumFractionDigits: 2 });
  const pctTotal = () => Math.round(state.treasury.buckets.reduce((n, b) => n + parseNum(b.pct), 0) * 100) / 100;
  const pctLine = (total) => (total === 100 ? "The six parts make one hundred." : "The parts add up to " + total + ". Adjust them to make one hundred.");
  function refreshTreasury() {
    state.treasury.buckets.forEach((b, i) => { const el = root.querySelector(`[data-amt="${i}"]`); if (el) el.innerHTML = money(bucketAmount(b)); });
    const el = document.getElementById("pct-total"); if (el) el.textContent = pctLine(pctTotal());
  }

  /* ───────── the Treasury ─────────
     Five rooms: the month at a glance, the ledger, the order (the six parts), goals and debts, and the theology of money.
     Amounts are kept in cents, as whole numbers, so nothing is lost to rounding. Lines come by hand or from a bank's CSV file,
     read here on the device (js/money.js). Nothing is sent anywhere. It lights, it never scores. */
  const MT = IL.MONEY_THEOLOGY, MN = IL.money;
  const TX_MAX = 8000;
  const BUCKET_RC = ["rc-f0", "rc-f2", "rc-f1", "rc-f3", "rc-f4", "rc-f5"]; // first fruits keeps the gold of the centre
  const mtext = (c) => state.treasury.currency + (c / 100).toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mc = (c) => esc(mtext(c));
  const mcs = (c) => (c < 0 ? "−" : "") + mc(Math.abs(c));
  const monthOf = (iso) => iso.slice(0, 7);
  const isMonth = (s) => typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
  const monthName = (mk) => { const [y, m] = mk.split("-").map(Number); return fmt(new Date(y, m - 1, 1), { month: "long", year: "numeric" }); };
  const shiftMonth = (mk, n) => { const [y, m] = mk.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const shortDay = (iso) => fmt(fromISO(iso), { day: "numeric", month: "short" });
  function placeName(c) {
    if (c === "in") return "Income";
    if (c === "move") return "Between my own accounts";
    if (/^b[0-5]$/.test(c)) return state.treasury.buckets[+c[1]].name;
    return "Not yet placed";
  }
  const placeOptions = (sel) => [["", "Not yet placed"], ["in", "Income"]].concat(state.treasury.buckets.map((b, i) => ["b" + i, b.name]), [["move", "Between my own accounts"]])
    .map(([v, l]) => `<option value="${v}" ${sel === v ? "selected" : ""}>${esc(l)}</option>`).join("");

  // One month, added up. A refund into a part makes that part smaller. Money moved between your own accounts is not counted.
  function monthSums(mk) {
    const s = { in: 0, out: 0, b: [0, 0, 0, 0, 0, 0], unplaced: 0, n: 0, payees: {}, names: {} };
    state.treasury.tx.forEach((x) => {
      if (x.d.slice(0, 7) !== mk) return; s.n++;
      if (x.c === "move") return;
      if (x.c === "in") { s.in += x.a; return; }
      if (x.c === "") { s.unplaced++; if (x.a > 0) { s.in += x.a; return; } s.out += -x.a; }
      else { const i = +x.c[1]; s.b[i] += -x.a; s.out += -x.a; }
      if (x.a < 0) { const k = MN.key(x.t) || x.t.toLowerCase(); s.payees[k] = (s.payees[k] || 0) - x.a; if (!s.names[k]) s.names[k] = x.t.split(" · ")[0].slice(0, 40); }
    });
    return s;
  }
  // The share of each part for the month: from what actually came in, or from the expected income while nothing has.
  const shareBase = (s) => (s.in > 0 ? s.in : Math.round(parseNum(state.treasury.income) * 100));
  const shareOf = (i, base) => Math.round((base * parseNum(state.treasury.buckets[i].pct)) / 100);

  function insights(mk, s) {
    const T = state.treasury, base = shareBase(s), out = [], intent = parseNum(T.buckets[0].pct);
    if (!s.n) { out.push(["Nothing is written for " + monthName(mk) + " yet. Add a line by hand, or bring in your bank's file in the Ledger.", "ledger"]); return out; }
    if (s.in > 0) {
      const pct = Math.round((s.b[0] / s.in) * 1000) / 10, want = Math.round((s.in * intent) / 100);
      if (intent > 0 && s.b[0] >= want) out.push(["First fruits given: " + mtext(s.b[0]) + ", " + pct + "% of what came in. Thanks be to God.", ""]);
      else if (intent > 0) out.push(["Given so far: " + mtext(s.b[0]) + " (" + pct + "%). Your intention is " + intent + "%: " + mtext(want - s.b[0]) + " more would keep it.", "order"]);
    }
    if (s.unplaced) out.push([s.unplaced + (s.unplaced === 1 ? " line waits" : " lines wait") + " for a place.", "unplaced"]);
    for (let i = 1; i < 6; i++) { const sh = shareOf(i, base); if (sh > 0 && s.b[i] > sh) out.push([T.buckets[i].name + " is " + mtext(s.b[i] - sh) + " beyond its share this month.", ""]); }
    const top = Object.keys(s.payees).sort((a, b) => s.payees[b] - s.payees[a]).slice(0, 3);
    if (top.length) out.push(["Most went to: " + top.map((k) => s.names[k] + " (" + mtext(s.payees[k]) + ")").join(", ") + ".", ""]);
    if (s.in > 0 && s.out > s.in) out.push(["More went out than came in: " + mtext(s.out - s.in) + ". Look at it once, calmly, with the figures in front of you, and bring it to prayer.", ""]);
    T.goals.filter((g) => !g.done && isISO(g.by) && g.by > todayISO()).forEach((g) => {
      const left = g.target - g.have, months = Math.max(1, Math.round(L.daysBetween(new Date(), fromISO(g.by)) / 30.4));
      if (left > 0) out.push([(g.kind === "debt" ? "To be free of " : "To reach ") + g.name + " by " + prettyISO(g.by) + ": about " + mtext(Math.ceil(left / months)) + " a month.", "goals"]);
    });
    return out;
  }

  function treNav() {
    const tabs = [["overview", "The month"], ["ledger", "Ledger"], ["order", "The order"], ["goals", "Goals and debts"], ["theology", "Theology of money"]];
    return `<div class="tnav" role="group" aria-label="The Treasury">${tabs.map(([v, l]) => `<button class="pill ${ui.tre === v ? "gold" : ""}" data-act="tre" data-v="${v}" aria-pressed="${ui.tre === v}">${l}</button>`).join("")}</div>`;
  }
  const monthBar = () => `<div class="mbar"><button class="icobtn" data-act="tremonth" data-n="-1" aria-label="The month before">${icon("chev", 18)}</button>
    <b>${esc(monthName(ui.treMonth))}</b><button class="icobtn fwd" data-act="tremonth" data-n="1" aria-label="The month after">${icon("chev", 18)}</button></div>`;

  function Treasury() {
    if (!isMonth(ui.treMonth)) ui.treMonth = monthOf(todayISO());
    const room = { overview: treOverview, ledger: treLedger, order: treOrder, goals: treGoals, theology: treTheology }[ui.tre] || treOverview;
    return `<h1 class="h1">The Treasury</h1><p class="lede">Receive, bless, spend, return. Money is one more place where love becomes visible.</p>
      ${treNav()}${room()}<p class="creed">Where thy treasure is, there is thy heart also.</p>`;
  }

  function treOverview() {
    const T = state.treasury, mk = ui.treMonth, s = monthSums(mk), base = shareBase(s), left = s.in - s.out;
    const card = (cls, rub, val, line) => `<div class="pane pad mcard ${cls}"><span class="rub">${rub}</span><b class="mnum">${val}</b><span class="note">${line}</span></div>`;
    const cards = `<div class="mcards">
      ${card("rc-f1", "Received", mc(s.in), "Income, with thanks")}
      ${card("rc-f0", "Returned", mc(s.b[0]), s.in > 0 ? Math.round((s.b[0] / s.in) * 1000) / 10 + "% given first" : "First fruits and alms")}
      ${card("rc-f3", "Spent", mc(s.out - s.b[0]), "Justice, providence, needs, calling, gladness")}
      ${card(left < 0 ? "rc-f2" : "rc-f4", "Still in hand", mcs(left), left < 0 ? "More went out than came in" : "Not yet told where to go")}</div>`;
    const bars = T.buckets.map((b, i) => {
      const sh = shareOf(i, base), w = sh > 0 ? Math.min(100, Math.round((s.b[i] / sh) * 100)) : s.b[i] > 0 ? 100 : 0;
      return `<div class="pbar ${BUCKET_RC[i]}"><div class="pbar-top"><b>${esc(b.name)}</b><span>${mc(s.b[i])}<span class="note"> of ${mc(sh)}</span></span></div>
        <div class="pbar-track" role="img" aria-label="${esc(b.name)}: ${esc(mtext(s.b[i]))} of a share of ${esc(mtext(sh))}"><i style="width:${w}%"></i></div></div>`;
    }).join("");
    const ins = insights(mk, s).map(([t, go]) => `<li>${esc(t)}${go ? ` <button class="link sm" data-act="${go === "unplaced" ? "treunplaced" : "tre"}" data-v="${go === "unplaced" ? "ledger" : esc(go)}">${go === "order" ? "See the order" : go === "goals" ? "Goals" : "Open"}</button>` : ""}</li>`).join("");
    const note = (T.months[mk] && T.months[mk].note) || "";
    return `${monthBar()}${cards}
      <div class="tgrid">
        <div class="stack"><div class="pane pad"><h2 class="rub">The six parts this month</h2>${bars}
          <p class="note mt">Shares are taken from ${s.in > 0 ? "what came in this month" : "your expected income, until something comes in"}. Change them under <button class="link sm" data-act="tre" data-v="order">The order</button>.</p></div>
          ${yearStrip(mk)}</div>
        <div class="stack"><div class="pane pad"><h2 class="rub">What the figures say</h2><ul class="plain ins">${ins}</ul></div>
          <div class="pane pad"><h2 class="rub">The hour with the figures</h2><p class="sub">Once a month, in God's presence. Read the lines, then answer slowly.</p>
            <ol class="mex">${MT.examen.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
            ${area("treasury.months." + mk + ".note", note, "What I see, and the one thing I will change.", "My notes for " + monthName(mk), 4)}</div></div>
      </div>`;
  }
  // The year at a glance: what came in, what went out, what was given, month by month.
  function yearStrip(mk) {
    const y = mk.slice(0, 4), months = Array.from({ length: 12 }, (_, i) => y + "-" + String(i + 1).padStart(2, "0"));
    const sums = months.map((m) => monthSums(m)), max = Math.max(1, ...sums.map((s) => Math.max(s.in, s.out)));
    const tot = sums.reduce((a, s) => ({ in: a.in + s.in, out: a.out + s.out, give: a.give + s.b[0] }), { in: 0, out: 0, give: 0 });
    const h = (v) => Math.max(v > 0 ? 3 : 0, Math.round((v / max) * 72));
    return `<div class="pane pad"><h2 class="rub">The year ${esc(y)}</h2>
      <div class="ystrip">${months.map((m, i) => { const s = sums[i];
        return `<button class="ycol ${m === mk ? "now" : ""}" data-act="tregomonth" data-m="${m}" aria-label="${esc(monthName(m))}: in ${esc(mtext(s.in))}, out ${esc(mtext(s.out))}, given ${esc(mtext(s.b[0]))}">
          <span class="ybars"><i class="yi" style="height:${h(s.in)}px"></i><i class="yo" style="height:${h(s.out)}px"></i><i class="yg" style="height:${h(s.b[0])}px"></i></span><span class="ym">${esc(fmt(fromISO(m + "-01"), { month: "narrow" }))}</span></button>`; }).join("")}</div>
      <ul class="ykey"><li><i class="yi"></i>In ${mc(tot.in)}</li><li><i class="yo"></i>Out ${mc(tot.out)}</li><li><i class="yg"></i>Given ${mc(tot.give)}</li></ul></div>`;
  }

  function treLedger() {
    const T = state.treasury, f = (ui.treFind || "").trim().toLowerCase(), mk = ui.treMonth;
    let list = T.tx.filter((x) => (f ? (x.t + " " + placeName(x.c)).toLowerCase().includes(f) : x.d.slice(0, 7) === mk));
    if (ui.treUnplaced) list = list.filter((x) => x.c === "");
    list = list.slice().sort((a, b) => b.d.localeCompare(a.d) || b.a - a.a);
    const shown = list.slice(0, 400), unplacedAll = T.tx.filter((x) => x.c === "").length;
    const imp = ui.imp;
    return `${f ? "" : monthBar()}
      <div class="tgrid">
      <div class="stack">
        <div class="pane pad"><h2 class="rub">Write a line</h2>
          <div class="frow"><label class="fieldset fix"><span class="lab">Date</span><input class="in" type="date" id="tx-d" data-draft value="${esc(todayISO())}"></label>
            <label class="fieldset"><span class="lab">Amount</span><input class="in" id="tx-a" data-draft inputmode="decimal" placeholder="12,50"></label></div>
          <label class="fieldset"><span class="lab">What it was</span><input class="in" id="tx-t" data-draft maxlength="140" placeholder="e.g. Albert Heijn, a gift to the parish"></label>
          <div class="frow"><label class="fieldset"><span class="lab">Where it belongs</span><select class="in" id="tx-c" data-draft>${placeOptions("b3")}</select></label>
            <div class="fix"><button class="gold-btn" data-act="txadd">Add</button></div></div>
          <p class="note">Income goes in as it is. Everything else is counted as going out.</p></div>
        ${caps.sample ? aiPane() : ""}
        <div class="pane pad"><h2 class="rub">Bring in a bank statement</h2>
          ${imp ? `<div class="confirm" role="group" aria-label="Bring in these lines"><p>${imp.format === "Claude" ? "Claude wrote" : esc(imp.format) + " file:"} ${imp.fresh.length} new ${imp.fresh.length === 1 ? "line" : "lines"}, from ${esc(prettyISO(imp.from))} to ${esc(prettyISO(imp.to))}.${imp.dup ? " " + imp.dup + " already here, left out." : ""}${imp.skipped ? " " + imp.skipped + " without a date or amount, left out." : ""} ${imp.format === "Claude" ? "Check every line before you keep them." : imp.placed + " placed by a first guess; check them."}</p>
            ${imp.format === "Claude" && imp.fresh.length ? `<div class="txlist ailist">${imp.fresh.slice(0, 60).map((x) => `<div class="airow"><span class="txd">${esc(shortDay(x.d))}</span><span class="txt">${esc(x.t)}<span class="note"> · ${esc(placeName(x.c))}</span></span><span class="txa ${x.a > 0 ? "pos" : ""}">${x.a > 0 ? "+" : "−"}${mc(Math.abs(x.a))}</span></div>`).join("")}</div>${imp.fresh.length > 60 ? `<p class="note">And ${imp.fresh.length - 60} more.</p>` : ""}` : ""}
            <div class="btnrow">${imp.fresh.length ? `<button class="gold-btn" data-act="impyes">Bring them in</button>` : ""}<button class="pill" data-act="impno">${imp.fresh.length ? "Not now" : "Close"}</button></div></div>`
          : `<p class="sub">Export your statement from your bank's website or app (or from PocketSmith) as a CSV file, and choose it here. It is read on this device and never sent anywhere. A month brought in twice adds nothing twice.</p>
            ${PREVIEW ? "" : `<input class="mt" type="file" id="csv-file" accept=".csv,.txt,text/csv,text/plain" aria-label="Choose a bank statement file">`}
            <p class="note mt">Works with ING, Rabobank, ABN AMRO, bunq, Revolut, ASN, Triodos, Knab, PocketSmith and most others.</p>`}</div>
        ${Object.keys(T.rules).length ? `<div class="pane quiet pad"><h2 class="rub">What the Treasury has learned</h2><p class="sub">When you place a line, lines like it go to the same place next time. ${Object.keys(T.rules).length} ${Object.keys(T.rules).length === 1 ? "pattern" : "patterns"} so far.</p>
          <div class="btnrow mt"><button class="pill" data-act="rulesclear">Forget what it learned</button></div></div>` : ""}
      </div>
      <div class="stack">
        <div class="pane pad">
          <div class="frow"><label class="fieldset"><span class="lab">Find</span><input class="in" id="tx-find" value="${esc(ui.treFind || "")}" placeholder="Search every month" autocomplete="off"></label></div>
          <div class="btnrow"><button class="pill ${ui.treUnplaced ? "gold" : ""}" data-act="treunplaced" aria-pressed="${!!ui.treUnplaced}">Only lines without a place${unplacedAll ? " (" + unplacedAll + ")" : ""}</button>
            ${unplacedAll ? `<button class="pill" data-act="txguess">Place them by a first guess</button>` : ""}
            ${unplacedAll && caps.sample ? `<button class="pill gold" data-act="aisort" ${ui.ai.busy ? "disabled" : ""}>${ui.ai.busy === "sort" ? "Claude is sorting…" : "Let Claude place them"}</button>` : ""}</div>
          <div class="txlist mt">${shown.length ? shown.map((x) => `<div class="txrow ${x.c === "" ? "open" : ""}">
            <span class="txd">${esc(shortDay(x.d))}</span>
            <span class="txt">${esc(x.t)}</span>
            <span class="txa ${x.a > 0 ? "pos" : ""}">${x.a > 0 ? "+" : "−"}${mc(Math.abs(x.a))}</span>
            <select class="in txc" data-txc="${esc(x.id)}" aria-label="Where this line belongs">${placeOptions(x.c)}</select>
            <button class="icobtn" data-act="txdel" data-id="${esc(x.id)}" aria-label="Remove this line">${icon("trash", 18)}</button></div>`).join("")
            : `<p class="sub">${f ? "Nothing found." : "No lines for " + esc(monthName(mk)) + " yet."}</p>`}</div>
          ${list.length > shown.length ? `<p class="note mt">Showing the newest ${shown.length} of ${list.length}. Search to narrow it.</p>` : ""}</div>
      </div></div>`;
  }

  function treOrder() {
    const T = state.treasury;
    return `<div class="tgrid"><div class="stack"><div class="pane pad"><h2 class="rub">Give first, then tell every euro where to go</h2>
      <div class="frow">${input("treasury.income", T.income, "0", "Expected income each month", "num", "")}${input("treasury.currency", T.currency, "€", "Currency", "num")}</div>
      <p class="note below">Write the amount as you usually do: 1.234,56 or 1234.56.</p>
      ${T.buckets.map((b, i) => `<div class="bucket ${BUCKET_RC[i]}"><span><b><i class="sw" aria-hidden="true"></i>${esc(b.name)}</b><span class="note" style="display:block">${esc(b.note)}</span></span>
        <input class="in pc" id="pc-${i}" inputmode="decimal" data-bind="treasury.buckets.${i}.pct" value="${esc(b.pct)}" aria-label="${esc(b.name)} percent" maxlength="8">
        <span class="amt" data-amt="${i}">${money(bucketAmount(b))}</span></div>`).join("")}
      <p class="note mt" id="pct-total" role="status">${pctLine(pctTotal())}</p></div></div>
      <div class="stack"><div class="pane quiet pad"><h2 class="rub">The four movements, in money</h2>
        ${MT.moves.map(([, n, t]) => `<p><b>${esc(n)}.</b> ${esc(t)}</p>`).join("")}
        <p class="note">The order of the parts is the order of love: God first, then justice, then prudence, then needs, then the calling, then gladness.</p></div>
      <p class="note">The proportions are a starting pattern, not a rule of the Church. Set them with someone you trust. This is not financial advice.</p></div></div>`;
  }

  function treGoals() {
    const T = state.treasury, open = T.goals.filter((g) => !g.done), done = T.goals.filter((g) => g.done);
    const row = (g) => {
      const w = g.target > 0 ? Math.min(100, Math.round((g.have / g.target) * 100)) : 0, left = Math.max(0, g.target - g.have);
      const months = isISO(g.by) && g.by > todayISO() ? Math.max(1, Math.round(L.daysBetween(new Date(), fromISO(g.by)) / 30.4)) : 0;
      return `<div class="pane pad goal ${g.kind === "debt" ? "rc-f2" : "rc-f1"}">
        <div class="pbar-top"><b>${esc(g.name)}</b><span class="tag">${g.kind === "debt" ? "A debt to repay" : "A reserve to build"}</span></div>
        <div class="pbar-track" role="img" aria-label="${w} percent"><i style="width:${w}%"></i></div>
        <p class="sub">${mc(g.have)} ${g.kind === "debt" ? "repaid" : "set aside"} of ${mc(g.target)}${g.done ? " · completed " + esc(prettyISO(g.done)) : left ? " · " + mc(left) + " to go" : ""}${months && left ? " · about " + mc(Math.ceil(left / months)) + " a month to finish by " + esc(prettyISO(g.by)) : ""}</p>
        ${g.done ? "" : `<div class="frow mt"><label class="fieldset"><span class="lab">${g.kind === "debt" ? "A repayment" : "Set aside"}</span><input class="in" id="gp-${esc(g.id)}" data-draft inputmode="decimal" placeholder="50"></label>
          <div class="fix"><button class="pill gold" data-act="goalpay" data-id="${esc(g.id)}">Add it</button></div></div>`}
        <div class="btnrow"><button class="link sm" data-act="goaldel" data-id="${esc(g.id)}">Remove</button></div></div>`;
    };
    return `<div class="tgrid"><div class="stack">
      <div class="pane pad"><h2 class="rub">A new goal</h2>
        <label class="fieldset"><span class="lab">Name</span><input class="in" id="g-name" data-draft maxlength="80" placeholder="e.g. Three months' reserve, Student loan"></label>
        <div class="frow"><label class="fieldset"><span class="lab">Kind</span><select class="in" id="g-kind" data-draft><option value="save">A reserve to build</option><option value="debt">A debt to repay</option></select></label>
          <label class="fieldset"><span class="lab">The whole amount</span><input class="in" id="g-target" data-draft inputmode="decimal" placeholder="3000"></label></div>
        <div class="frow"><label class="fieldset"><span class="lab">Already done</span><input class="in" id="g-have" data-draft inputmode="decimal" placeholder="0"></label>
          <label class="fieldset"><span class="lab">Hoped for by (optional)</span><input class="in" type="date" id="g-by" data-draft></label></div>
        <button class="gold-btn" data-act="goaladd">Add the goal</button></div>
      <div class="pane quiet pad"><p class="vtext sm"><i>Owe no man any thing, but to love one another.</i></p><p class="note">Romans 13:8. Justice before generosity, and prudence without fear. When a goal is reached, it goes on your timeline of graces.</p></div>
      </div><div class="stack">${open.length ? open.map(row).join("") : `<p class="sub">No open goals. A reserve of a few months' needs, and a plan for any debt, are the usual first two.</p>`}
      ${done.length ? `<h2 class="h2 mt">Completed</h2>${done.map(row).join("")}` : ""}</div></div>`;
  }

  function treTheology() {
    const moveName = (m) => (MT.moves.find((x) => x[0] === m) || [, ""])[1];
    return `<p class="lede sm">${esc(MT.lede)}</p>
      <div class="tgrid"><div class="stack">${MT.chapters.map((c) => `<details class="pane theo"><summary><span class="tag">${esc(moveName(c.move))}</span><b>${esc(c.title)}</b></summary><div class="pad">
        ${c.verse ? `<blockquote class="quote">${esc(c.verse[0])}<cite>${esc(c.verse[1])} · Douay-Rheims</cite></blockquote>` : ""}
        <p>${esc(c.text)}</p>
        ${c.verse2 ? `<blockquote class="quote">${esc(c.verse2[0])}<cite>${esc(c.verse2[1])}</cite></blockquote>` : ""}
        ${c.ccc ? `<h3 class="rub">The Catechism</h3><ul class="plain ccc">${c.ccc.map(([n, t]) => `<li><b>CCC ${esc(n)}</b> ${esc(t)}</li>`).join("")}</ul>` : ""}
        ${c.law ? `<p class="note">${esc(c.law)}</p>` : ""}
        <p class="ask"><span class="rub inl">To carry</span>${esc(c.ask)}</p></div></details>`).join("")}</div>
      <div class="stack"><div class="pane lit pad"><h2 class="rub">A steward's prayer over money</h2><p class="vtext sm">${esc(MT.prayer)}</p></div>
        <div class="pane pad"><h2 class="rub">Saints for the purse</h2>${MT.saints.map(([n, t]) => `<p><b>${esc(n)}.</b> ${esc(t)}</p>`).join("")}</div>
        <div class="pane quiet pad"><h2 class="rub">The monthly examen</h2><ol class="mex">${MT.examen.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></div>
        <p class="note">${esc(MT.note)} Catechism paragraphs are summarised, not quoted; read them in full to check.</p></div></div>`;
  }

  /* ───────── Christian Healing (More) ─────────
     Words in js/healing.js. Ten chapters in three stages, each with the Church's voice and the research side by side, and every source named. */
  function Healing() {
    const H = IL.HEALING; if (!H) return `<h1 class="h1">Christian Healing</h1><p class="lede">This room could not be opened.</p>`;
    const study = (id) => H.studies.find((x) => x.id === id);
    const cite = (list) => list.map(study).filter(Boolean).map((x) => outLink(x.url, x.short, "out inl")).join(", ");
    const chapter = (c) => `<details class="pane theo"><summary><b>${esc(c.title)}</b></summary><div class="pad">
        ${c.verse ? `<blockquote class="quote">${esc(c.verse[0])}<cite>${esc(c.verse[1])} · Douay-Rheims</cite></blockquote>` : ""}
        <p>${esc(c.text)}</p>
        ${c.verse2 ? `<blockquote class="quote">${esc(c.verse2[0])}<cite>${esc(c.verse2[1])}</cite></blockquote>` : ""}
        ${c.ccc ? `<h3 class="rub">The Church</h3><ul class="plain ccc">${c.ccc.map(([n, x]) => `<li><b>CCC ${esc(n)}</b> ${esc(x)}</li>`).join("")}</ul>` : ""}
        ${c.law ? `<p class="note">${esc(c.law)}</p>` : ""}
        <h3 class="rub">The research</h3>
        ${c.sci && c.sci.length ? `<ul class="plain sci">${c.sci.map(([x, src]) => `<li>${esc(x)} <span class="src">${cite(src)}</span></li>`).join("")}</ul>` : ""}
        <p class="note weigh"><b>How strong is this?</b> ${esc(c.strength)}</p>
        <p class="ask"><span class="rub inl">To carry</span>${esc(c.ask)}</p></div></details>`;
    return `<h1 class="h1">Christian Healing</h1><p class="lede">${esc(H.lede)}</p>
      <div class="tgrid"><div class="stack">
        <div class="pane quiet pad"><h2 class="rub">How to read this room</h2><p class="sm" style="margin:0">${esc(H.how)}</p></div>
        ${H.stages.map(([id, name, line]) => `<h2 class="h2 mt">${esc(name)}</h2><p class="note below"><i>${esc(line)}</i> Mark 5</p>${H.chapters.filter((c) => c.stage === id).map(chapter).join("")}`).join("")}
      </div>
      <div class="stack">
        <div class="pane quiet pad"><h2 class="rub">Before anything else</h2><p class="sm" style="margin:0">${esc(H.care)}</p></div>
        ${crisisNote()}
        <div class="pane lit pad"><h2 class="rub">A prayer for healing</h2><p class="vtext sm">${esc(H.prayer)}</p></div>
        <div class="pane quiet pad"><h2 class="rub">A weekly look at the wounds</h2><ol class="mex">${H.examen.map((q) => `<li>${esc(q)}</li>`).join("")}</ol></div>
        <div class="pane pad"><h2 class="rub">Saints for the sick</h2>${H.saints.map(([n, x]) => `<p><b>${esc(n)}.</b> ${esc(x)}</p>`).join("")}</div>
        <details class="pane theo"><summary><b>Sources</b></summary><div class="pad srcs">
          <h3 class="rub">The Church</h3><p class="sm">Scripture is quoted from the Douay-Rheims Bible.</p>
          ${H.church.map(([n, x, url]) => `<p class="sm"><b>${esc(n)}.</b> ${esc(x)} ${outLink(url, "Read", "out inl")}</p>`).join("")}
          <h3 class="rub">The books</h3>
          ${H.books.map(([who, title, ed, x]) => `<p class="sm"><b>${esc(who)}</b>, <i>${esc(title)}</i>. ${esc(ed)} ${esc(x)}</p>`).join("")}
          <p class="note">These four books are summarised from their publishers' descriptions and reviews, not quoted. Read them for themselves.</p>
          <h3 class="rub">The studies</h3>
          ${H.studies.map((x) => `<p class="sm">${esc(x.ref)} ${outLink(x.url, "DOI", "out inl")}</p>`).join("")}
        </div></details>
        <p class="note">${esc(H.note)} This room was written for the app and awaits a priest's review.</p>
      </div></div>`;
  }

  /* ───────── Claude fills it in (only inside Claude, where the host offers it) ─────────
     The person's own words, and any pictures they choose, go to Claude; Claude writes lines; nothing is kept until the person says so.
     Sorting sends only the descriptions and amounts of lines that have no place. */
  const PARTS_FOR_CLAUDE = () => state.treasury.buckets.map((b, i) => "b" + i + " = " + b.name + ": " + b.note).join("\n");
  function aiPane() {
    const A = ui.ai, im = caps.images;
    return `<div class="pane lit pad" id="ai-fill"><span class="rub">Only here, inside Claude</span><h2 class="h2">Let Claude fill it in</h2>
      <p class="sub">Tell Claude in your own words what came in and went out${im ? ", or add photographs of receipts or a bank statement" : ""}. Claude writes the lines, places each in one of the six parts, and shows them to you. Nothing is kept until you say so.</p>
      <label class="fieldset mt"><span class="lab">In my own words</span><textarea class="in" id="ai-text" data-draft rows="4" placeholder="e.g. Groceries at Albert Heijn 42,10 on Monday. Rent 720 on the 3rd. Gave 50 to the parish. A coaching invoice of 1.450 was paid."></textarea></label>
      ${im ? `<label class="fieldset"><span class="lab">Photographs (optional, up to ${Number(im.maxCount) || 1})</span><input type="file" id="ai-img" multiple accept="${esc((im.mediaTypes || []).join(","))}"></label>${A.files.length ? `<p class="note below">${A.files.length} ${A.files.length === 1 ? "photograph" : "photographs"} chosen. <button class="link sm" data-act="aiclear">Remove</button></p>` : ""}` : ""}
      <div class="btnrow">${A.busy === "fill" ? `<button class="pill" data-act="aistop">Stop</button><span class="note" role="status">Claude is reading. This can take a minute.</span>` : `<button class="gold-btn" data-act="aifill" ${A.busy ? "disabled" : ""}>Fill it in</button>`}</div>
      ${A.msg ? `<p class="note mt" role="status">${esc(A.msg)}</p>` : ""}
      <p class="note mt">What you write or add here is sent to Claude on your own account. Nothing else from the app is. Claude can misread; check each line.</p></div>`;
  }
  const aiErr = (e) => {
    const code = e && e.code;
    if (["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"].includes(code)) { caps.sample = null; return "Claude is not available here. The ledger and the bank file work the same."; }
    if (code === "images_unavailable") { caps.images = null; return "Photographs cannot be sent from here. Try words alone."; }
    return { cancelled: "", rate_limited: "Claude is busy or your usage limit is reached. Try again later.", session_expired: "Sign in to Claude again, then try once more.", image_rejected: "One of the photographs could not be read. Try another.", refused: "Claude declined this. Try different words.", invalid_json: "Claude's answer could not be read. Try again, perhaps with less at once.", prompt_too_large: "That is too much at once. Try one month at a time." }[code] ?? "Something went wrong on the way. Try again.";
  };
  function aiFill() {
    const sample = caps.sample, box = document.getElementById("ai-text"), words = box ? box.value.trim().slice(0, 20000) : "", files = ui.ai.files.slice();
    if (!sample || ui.ai.busy) return;
    if (!words && !files.length) { flash("Write what came in and went out" + (caps.images ? ", or add a photograph." : ".")); return; }
    const ctl = new AbortController(); ui.ai = Object.assign(ui.ai, { busy: "fill", msg: "", ctl }); render();
    const prompt = "You fill in a personal money ledger for a Catholic household. Today is " + todayISO() + ". The ledger is in " + state.treasury.currency + ".\n" +
      "From the person's words" + (files.length ? " and the attached photographs (receipts or bank statements)" : "") + ", list every single movement of money they describe. Do not invent any line, and do not add totals or balances as lines.\n" +
      "Place each line in exactly one place:\nin = income received\n" + PARTS_FOR_CLAUDE() + "\nmove = money moved between the person's own accounts\n" +
      "Use the date given; if only a weekday or a day of the month is given, take the most recent such date not after today; if no date at all, use today.\n" +
      'Reply with only JSON: {"lines":[{"date":"YYYY-MM-DD","amount":12.5,"description":"Albert Heijn groceries","place":"b3"}]}. amount is a positive number; the place says whether it came in or went out. description is short, in the person\'s language. At most 200 lines.\n\n' +
      "The person's words:\n<<<\n" + (words || "(none: read the photographs)") + "\n>>>";
    sample.json(prompt, files.length ? { signal: ctl.signal, images: files } : { signal: ctl.signal }).then((data) => {
      const raw = data && Array.isArray(data.lines) ? data.lines : Array.isArray(data) ? data : [];
      const rows = raw.slice(0, 200).map((x) => {
        const o = x && typeof x === "object" ? x : {}, c = IL.MONEY_PLACES.includes(o.place) ? o.place : "", n = Math.abs(MN.cents(o.amount));
        if (!n || n > 1e11) return null;
        const d = isISO(o.date) && o.date <= todayISO() ? o.date : todayISO();
        return { d, a: c === "in" ? n : -n, t: String(o.description == null ? "" : o.description).replace(/\s+/g, " ").trim().slice(0, 140) || placeName(c), c };
      }).filter(Boolean);
      ui.ai.busy = ""; ui.ai.ctl = null;
      if (!rows.length) { ui.ai.msg = "Claude found no amounts to write down. Try naming each amount."; render(); return; }
      ui.ai.msg = ""; ui.ai.files = []; ui.dropDrafts = true; ui.treUnplaced = false;
      importRows({ rows, skipped: 0, format: "Claude" });
      const el = document.getElementById("ai-fill"); if (el) el.scrollIntoView({ block: "start" });
    }, (e) => { ui.ai.busy = ""; ui.ai.ctl = null; ui.ai.msg = aiErr(e); render(); });
  }
  function aiSort() {
    const sample = caps.sample; if (!sample || ui.ai.busy) return;
    const open = state.treasury.tx.filter((x) => x.c === "").slice(0, 150); if (!open.length) return;
    const ctl = new AbortController(); ui.ai = Object.assign(ui.ai, { busy: "sort", msg: "", ctl }); render();
    const list = open.map((x, i) => i + "\t" + x.d + "\t" + (x.a > 0 ? "+" : "-") + (Math.abs(x.a) / 100).toFixed(2) + "\t" + x.t.replace(/\s+/g, " ")).join("\n");
    const prompt = "Place each line of a personal bank statement (Netherlands, Catholic household) in exactly one place.\n" +
      "in = income received (positive amounts are usually income)\n" + PARTS_FOR_CLAUDE() + "\nmove = money moved between the person's own accounts\n" +
      "If you cannot tell, use \"\". Reply with only JSON: {\"places\":[{\"i\":0,\"place\":\"b3\"}]}, one entry per line.\n\nLines (index, date, amount, description):\n" + list;
    sample.json(prompt, { signal: ctl.signal, modelTier: "quick" }).then((data) => {
      const got = data && Array.isArray(data.places) ? data.places : Array.isArray(data) ? data : [];
      let n = 0;
      got.forEach((p) => { const o = p && typeof p === "object" ? p : {}, i = Number(o.i), x = Number.isInteger(i) ? open[i] : null;
        if (!x || x.c !== "" || !IL.MONEY_PLACES.includes(o.place)) return;
        if ((o.place === "in") !== (x.a > 0) && o.place !== "move") return; // income must come in; a part must go out
        x.c = o.place; n++; });
      ui.ai.busy = ""; ui.ai.ctl = null; ui.ai.msg = ""; save(); render();
      flash(n ? "Claude placed " + n + (n === 1 ? " line" : " lines") + ". Check them; change any with the menu." : "Claude could not place these. Place them by hand, and the Treasury learns.");
    }, (e) => { ui.ai.busy = ""; ui.ai.ctl = null; const m = aiErr(e); if (m) flash(m); render(); });
  }

  // Bring in the lines that a bank file gave, with a first guess for each place.
  function importRows(res) {
    const T = state.treasury, have = {};
    T.tx.forEach((x) => { const p = MN.print(x); have[p] = (have[p] || 0) + 1; });
    const seenNow = {}, fresh = []; let dup = 0, placed = 0;
    res.rows.forEach((r) => { const p = MN.print(r); seenNow[p] = (seenNow[p] || 0) + 1; if (seenNow[p] <= (have[p] || 0)) { dup++; return; }
      const c = IL.MONEY_PLACES.includes(r.c) ? r.c : MN.guess(r.t, r.a, T.rules); if (c) placed++; fresh.push({ id: uid(), d: r.d, a: r.a, t: r.t, c, s: "csv" }); });
    const ds = res.rows.map((r) => r.d).sort();
    ui.imp = { fresh, dup, placed, skipped: res.skipped, format: res.format, from: ds[0], to: ds[ds.length - 1] };
    render();
  }
  function addTx(list) {
    const T = state.treasury; T.tx = T.tx.concat(list);
    if (T.tx.length > TX_MAX) { T.tx.sort((a, b) => a.d.localeCompare(b.d)); const cut = T.tx.length - TX_MAX; T.tx = T.tx.slice(cut); flash("The ledger keeps " + TX_MAX + " lines. The oldest " + cut + " were let go."); }
    save();
    if (!state.stickers.firstfruits && T.tx.some((x) => x.c === "b0" && x.a < 0)) setTimeout(() => giveSticker("firstfruits"), 400);
  }
  // A place chosen by hand is remembered, and lines like it that have no place yet follow it.
  function placeTx(id, c) {
    const T = state.treasury, x = T.tx.find((y) => y.id === id); if (!x || !IL.MONEY_PLACES.concat([""]).includes(c)) return;
    x.c = c; const k = MN.key(x.t); let more = 0;
    if (k && c) { T.rules[k] = c; const ks = Object.keys(T.rules); if (ks.length > 600) delete T.rules[ks[0]];
      T.tx.forEach((y) => { if (y !== x && y.c === "" && MN.key(y.t) === k && (c === "in") === (y.a > 0)) { y.c = c; more++; } }); }
    save(); render();
    if (more) flash("Placed, and " + more + " more like it.");
    if (c === "b0" && !state.stickers.firstfruits) setTimeout(() => giveSticker("firstfruits"), 300);
  }

  /* ───────── the accountability buddy ─────────
     A name, an agreed rhythm, and a reminder to call. Your notes stay here; nothing is written for you to send. */
  const BD = IL.BUDDY;
  const rhythmOf = (b) => BD.rhythms.find((r) => r[0] === b.rhythm) || BD.rhythms[1];
  // The next call: the agreed weekday, once the rhythm has come round since the last call (or since the agreement began).
  function buddyNext() {
    const b = state.buddy; if (!b.name) return null;
    const last = b.log.length ? b.log[b.log.length - 1].d : "";
    let d = last ? L.shift(fromISO(last), rhythmOf(b)[2] - 3) : fromISO(isISO(b.since) ? b.since : todayISO());
    if (!last && L.iso(d) > todayISO()) d = fromISO(todayISO());
    for (let i = 0; i < 7 && d.getDay() !== b.weekday; i++) d = L.shift(d, 1);
    return L.iso(d);
  }
  const buddyDue = () => { const n = buddyNext(); return n && n <= todayISO() ? n : null; };
  function buddyEvent() {
    const b = state.buddy, n = buddyNext(); if (!n) return null;
    const wd = ICS_WD[b.weekday], rr = b.rhythm === "weekly" ? "FREQ=WEEKLY;BYDAY=" + wd : b.rhythm === "monthly" ? "FREQ=MONTHLY;BYDAY=" + (Math.min(4, Math.ceil(fromISO(n).getDate() / 7))) + wd : "FREQ=WEEKLY;INTERVAL=2;BYDAY=" + wd;
    return { uid: "buddy", kind: "buddy", field: "heart", date: fromISO(n), time: b.time, minutes: 30, rrule: rr, alarm: 15,
      summary: "Call with " + b.name, description: [b.agreed, "Bring: " + BD.questions.slice(0, 3).join(" ")].filter(Boolean).join("\n\n") };
  }
  function reachLink(b) {
    const r = (b.reach || "").trim(); if (!r) return "";
    if (/^\+?[\d\s()-]{6,}$/.test(r)) return `<a class="gold-btn" href="tel:${esc(r.replace(/[^\d+]/g, ""))}">Call ${esc(b.name)}</a><span class="note">${esc(r)}</span>`;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r)) return `<a class="pill gold" href="mailto:${esc(r)}">Write to ${esc(b.name)}</a><span class="note">${esc(r)}</span>`;
    return `<span class="note">${esc(r)}</span>`;
  }
  function Buddy() {
    const b = state.buddy, next = buddyNext(), due = buddyDue(), r = rhythmOf(b);
    const setup = `<div class="pane pad"><h2 class="rub">The agreement</h2>
      <div class="frow">${input("buddy.name", b.name, "e.g. Nadia", "My buddy")}${input("buddy.reach", b.reach, "Phone or email, optional", "How I reach them")}</div>
      <div class="frow"><label class="fieldset"><span class="lab">How often</span><select class="in" data-bsel="rhythm">${BD.rhythms.map(([v, l]) => `<option value="${v}" ${b.rhythm === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="fieldset"><span class="lab">On</span><select class="in" data-bsel="weekday">${WEEKDAYS.map((w, i) => `<option value="${i}" ${b.weekday === i ? "selected" : ""}>${w}</option>`).join("")}</select></label>
        <label class="fieldset fix"><span class="lab">At</span><input class="in tm" type="time" data-bind="buddy.time" id="b-time" value="${esc(b.time)}"></label></div>
      <span class="lab">The fields we hold each other to</span>
      <div class="chips">${FIELDS.map((f) => `<button class="chip ${rc(f.id)}" data-act="bfield" data-f="${esc(f.id)}" aria-pressed="${b.fields.includes(f.id)}">${f.n} · ${esc(f.name)}</button>`).join("")}</div>
      ${area("buddy.agreed", b.agreed, "What we agreed, in a sentence or two.", "What we hold each other to", 3)}</div>`;
    if (!b.name) return `<h1 class="h1">The accountability buddy</h1><p class="lede">${esc(BD.lede)}</p>
      <blockquote class="quote">${esc(BD.why)}<cite>${esc(BD.whyRef)} · Douay-Rheims</cite></blockquote>${setup}
      <div class="pane quiet pad"><h2 class="rub">A simple covenant</h2><ol class="mex">${BD.covenant.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div><p class="note">${esc(BD.note)}</p>`;
    return `<h1 class="h1">The accountability buddy</h1><p class="lede">${esc(BD.lede)}</p>
      <div class="tgrid"><div class="stack">
        <div class="pane ${due ? "lit" : ""} pad"><span class="rub">${due ? "Due" : "Next call"}</span><h2 class="h2">${esc(b.name)}, ${esc(longDate(next))}${isTime(b.time) ? " at " + esc(b.time) : ""}</h2>
          <p class="sub">${esc(r[1])} on ${esc(WEEKDAYS[b.weekday])}s${b.fields.length ? ". Holding each other to " + b.fields.map((id) => fieldById(id).n + " " + fieldById(id).name).join(", ") : ""}.</p>
          <div class="btnrow mt">${reachLink(b)}<button class="pill gold" data-act="blogopen">${ui.blog ? "Close" : "We spoke"}</button>${canSave() || PREVIEW ? `<button class="pill" data-act="bics">Put the calls in my calendar</button>` : ""}</div>
          ${ui.blog ? `<div class="confirm mt" role="group" aria-label="Note the call"><div class="frow"><label class="fieldset fix"><span class="lab">When</span><input class="in" type="date" id="bl-d" data-draft value="${esc(todayISO())}" max="${esc(todayISO())}"></label></div>
            <label class="fieldset"><span class="lab">A private note (optional)</span><textarea class="in" id="bl-n" data-draft rows="3" placeholder="What I said I would do. What to pray for."></textarea></label>
            <div class="btnrow"><button class="gold-btn" data-act="blog">Keep it</button></div></div>` : ""}</div>
        <div class="pane pad"><h2 class="rub">To bring to the call</h2><p class="sub">For you to look at before you speak. You say what you choose.</p><ol class="mex">${BD.questions.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
          ${area("buddy.next", b.next, "What I want to say or ask next time.", "For next time", 2)}</div>
        ${setup}</div>
      <div class="stack"><div class="pane pad"><h2 class="rub">Our calls</h2>${b.log.length ? `<ol class="plain blog">${b.log.slice().reverse().map((x) => `<li><b>${esc(prettyISO(x.d))}</b>${x.n ? `<p>${esc(x.n)}</p>` : ""}<button class="link sm" data-act="bldel" data-id="${esc(x.id)}">Remove</button></li>`).join("")}</ol>` : `<p class="sub">After your first call, tap "We spoke". Only the date is needed.</p>`}</div>
        <div class="pane quiet pad"><h2 class="rub">The covenant</h2><ol class="mex">${BD.covenant.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div>
        <p class="note">${esc(BD.note)} The notes here stay on this device.</p>
        <button class="link" data-act="bend">End this agreement</button>${ui.bend ? `<div class="confirm" role="group"><p>Clear the buddy's name and the agreement? Your notes of past calls are kept.</p><div class="btnrow"><button class="gold-btn" data-act="bendyes">Yes, end it</button><button class="pill" data-act="bend">Keep it</button></div></div>` : ""}</div></div>`;
  }

  /* ───────── the timeline of graces ─────────
     Highlights from every field, coloured by field. Stickers appear on it by themselves; reached goals are added to it. */
  const TL = IL.TIMELINE;
  function addHighlight(h) {
    const t = String(h.t || "").trim().slice(0, 120); if (!t || !isISO(h.d)) return null;
    if (h.k && state.highlights.some((x) => x.k === h.k && x.t === t)) return null;
    const x = { id: uid(), d: h.d, t, x: String(h.x || "").slice(0, 1000), f: canonField(h.f), k: ["goal", "debt", "buddy"].includes(h.k) ? h.k : "" };
    state.highlights.push(x); save(); return x;
  }
  function timelineItems() {
    const items = state.highlights.map((h) => Object.assign({ own: true }, h));
    IL.STICKERS.forEach((k) => { const d = state.stickers[k.id]; if (isISO(d)) items.push({ id: "s-" + k.id, d, t: k.name, x: k.line, f: k.field, k: "sticker" }); });
    return items.sort((a, b) => b.d.localeCompare(a.d));
  }
  function Timeline() {
    const fl = ui.tlField || "all", all = timelineItems(), items = all.filter((x) => fl === "all" || x.f === fl);
    const years = []; items.forEach((x) => { const y = x.d.slice(0, 4); if (!years.length || years[years.length - 1][0] !== y) years.push([y, []]); years[years.length - 1][1].push(x); });
    const form = `<div class="pane pad" id="tl-form"><h2 class="rub">Keep a grace</h2>
      <div class="frow"><label class="fieldset fix"><span class="lab">Date</span><input class="in" type="date" id="hl-d" value="${esc(ui.tlDate || todayISO())}" max="${esc(todayISO())}"></label>
        <label class="fieldset"><span class="lab">Field</span><select class="in" id="hl-f">${FIELDS.map((f) => `<option value="${esc(f.id)}" ${(ui.tlNewField || (fl !== "all" ? fl : "soul")) === f.id ? "selected" : ""}>${f.n} · ${esc(f.name)}</option>`).join("")}</select></label></div>
      <label class="fieldset"><span class="lab">What happened</span><input class="in" id="hl-t" maxlength="120" value="${esc(ui.tlTitle || "")}" placeholder="In a line"></label>
      <div class="chips">${TL.prompts.map((p) => `<button class="pill" data-act="tlprompt" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>
      <label class="fieldset mt"><span class="lab">Where I saw God in it (optional)</span><textarea class="in" id="hl-x" data-draft rows="2"></textarea></label>
      <button class="gold-btn" data-act="hladd">Keep it on the timeline</button></div>`;
    return `<h1 class="h1">The timeline of graces</h1><p class="lede">${esc(TL.lede)}</p>
      <div class="tgrid"><div class="stack">${form}
        <div class="pane quiet pad"><p class="note">Stickers come onto the timeline by themselves, and so do the goals and debts you complete in the Treasury. Everything stays on this device.</p></div></div>
      <div class="stack"><div class="chips tlchips"><button class="pill ${fl === "all" ? "gold" : ""}" data-act="tlf" data-f="all" aria-pressed="${fl === "all"}">All fields</button>${FIELDS.map((f) => `<button class="pill tlpill ${rc(f.id)} ${fl === f.id ? "gold" : ""}" data-act="tlf" data-f="${esc(f.id)}" aria-pressed="${fl === f.id}"><i class="sw" aria-hidden="true"></i>${f.n}</button>`).join("")}</div>
        ${years.length ? years.map(([y, list]) => `<h2 class="h2 tly">${esc(y)}</h2><ol class="tl">${list.map((x) => { const f = fieldById(x.f);
          return `<li class="${f ? rc(f.id) : "rc-f0"} ${x.k === "sticker" ? "stk" : ""}"><span class="tldot" aria-hidden="true"></span><div class="tlbody"><span class="tld">${esc(fmt(fromISO(x.d), { day: "numeric", month: "long" }))}${f ? ` · <span class="fname ${rc(f.id)}">${f.n} ${esc(f.name)}</span>` : ""}${x.k === "sticker" ? " · a sticker" : x.k === "goal" || x.k === "debt" ? " · from the Treasury" : ""}</span>
            <b>${esc(x.t)}</b>${x.x ? `<p>${esc(x.x)}</p>` : ""}${x.own ? `<button class="link sm" data-act="hldel" data-id="${esc(x.id)}">Remove</button>` : ""}</div></li>`; }).join("")}</ol>`).join("")
          : `<p class="sub">${fl === "all" ? "Nothing on the timeline yet. Begin with one grace you still remember." : "Nothing in this field yet."}</p>`}</div></div>`;
  }

  function Prayers() {
    return `<h1 class="h1">Prayers of the steward</h1><p class="sub">Written for private use. They are not liturgical texts.</p>
      ${PRAYERS.map(([t, p]) => `<div class="pane pad"><h2 class="rub">${esc(t)}</h2><p class="vtext sm">${esc(p)}</p></div>`).join("")}
      <div class="pane pad"><h2 class="rub">The four movements</h2>${MOVES.map((m) => `<p><b>${m.name}.</b> ${esc(m.prayer)}</p>`).join("")}</div>
      <p class="note">For the Church's own prayers, the readings and the Hours, see <button class="link sm" data-act="sub" data-s="companions">Companions</button>.</p>`;
  }

  function Companions() {
    return `<h1 class="h1">Companions</h1>
      <p class="lede">Illuminated Life keeps your Rule. These apps give you the prayers themselves.</p>
      <p class="note">They are independent works; we are not affiliated with them. Some have paid features.</p>
      ${COMPANIONS.map((c) => `<div class="pane pad comp"><h2 class="h3">${esc(c.name)}</h2><p>${esc(c.good)}</p>
        <p class="note">Serves: ${esc(c.fields.map((id) => (fieldById(id) || {}).name).filter(Boolean).join(", "))}. ${esc(c.anchors)}.</p>
        <p class="complink">${outLink(c.url, "Open " + c.name)}<span class="note">${esc(c.where)}</span></p></div>`).join("")}
      <div class="pane quiet pad"><span class="rub">How to use them here</span><p class="sub">In your Rule, tap the pen beside a practice and choose a companion. Today then shows a small link beside that practice. The link opens the other app's page. Nothing from this app is shared with it.</p>
        <p class="mt"><button class="link" data-act="tab" data-t="rule">Open my Rule</button></p></div>`;
  }

  function Backup() {
    const lb = state.meta.lastBackup ? new Date(state.meta.lastBackup) : null, np = photoIds(state).length, R = ph.restore;
    return `<h1 class="h1">Keep my words safe</h1><p class="lede">Everything you write lives only in this browser, on this device. Nothing is sent anywhere.</p>
      <div class="pane pad"><h2 class="rub">Back up</h2><p class="sub">Clearing your browser data erases the app's memory. Keep a copy.</p>
        <div class="btnrow mt">${canSave() ? `<button class="gold-btn" data-act="download">Save a backup file</button>` : ""}<button class="pill gold" data-act="copybackup">Copy my backup as text</button></div>
        <p class="note gap" id="backup-nophotos">Photographs are not in this file.</p>
        <p class="note" id="last-backup">${lb ? "Last backup: " + esc(fmt(lb, { day: "numeric", month: "long", year: "numeric" })) : "Never backed up"}</p>
        <textarea class="in mt" id="backup-out" rows="3" readonly hidden aria-label="Backup text"></textarea>
        ${np && ph.ok === true && canSave() ? `<div class="bkphotos"><h3 class="rub">With photographs</h3><p class="sub">One larger file: your words, and your ${np === 1 ? "photograph" : nPhotos(np)} with them.</p>
          ${ph.bk ? `<div class="confirm mt" id="bk-confirm" role="group" aria-label="Back up with photographs"><p>${esc(sizeWords(ph.bk.bytes))}, with ${esc(nPhotos(ph.bk.n))}. Save it where there is room. It can take a moment.</p>
            <div class="btnrow"><button class="gold-btn" data-act="bkphotos2" ${ph.bk.busy ? "disabled" : ""}>${ph.bk.busy ? "One moment…" : "Save the file"}</button><button class="pill" data-act="bkphotosno">Not now</button></div></div>`
            : `<div class="btnrow mt"><button class="pill gold" data-act="bkphotos1">Back up with photographs</button></div>`}</div>` : ""}</div>
      <div class="pane pad"><h2 class="rub">Restore</h2><p class="sub">Paste a backup here, or choose a backup file. This replaces what is on this device.</p>
        ${R ? `<div class="confirm mt" id="restore-confirm" role="group" aria-label="Restore this backup"><p>${esc(restoreWords(R))}</p>
          <div class="btnrow"><button class="gold-btn" data-act="restoreyes" ${R.busy ? "disabled" : ""}>${R.busy ? "One moment…" : "Yes, restore it"}</button><button class="pill" data-act="restoreno">Keep what is here</button></div></div>`
          : `<textarea class="in mt" id="backup-in" rows="3" placeholder="Paste your backup text" aria-label="Paste a backup" autocomplete="off" spellcheck="false"></textarea>
        <div class="btnrow mt"><button class="pill gold" data-act="importpaste">Restore from this text</button>${PREVIEW ? "" : `<input type="file" id="backup-file" accept="application/json,.json" aria-label="Choose a backup file">`}</div>
        ${ph.ok === true ? `<p class="note mt">A file with photographs brings them back too. A file without them leaves the photographs on this device with their days.</p>` : ""}`}</div>
      <div class="pane pad"><h2 class="rub">Erase</h2><p class="sub">Remove everything this app has stored on this device${ph.ok === true ? ", photographs too" : ""}.</p>
        <div class="btnrow mt"><button class="pill" data-act="erase1">Erase everything</button><button class="pill" id="erase2" data-act="erase2" hidden>Yes, erase it all</button></div></div>`;
  }

  function About() {
    return `<span class="rub">Illuminated Life · the beginning of eternal joy</span><h1 class="h1">About this app</h1><div class="prose">
      <p class="lede">Be holy, for I am holy.</p><p>Self-knowledge in the presence of God, turned into times and places for love.</p>
      <p>Illuminated Life is the companion to the book <i>Illuminated: The Image of God, Embodied</i>. Every screen is a chapter of that book in working form. Read the theology first. Without it, this is only a task list with a candle on it.</p>
      <h2 class="h2 mt">What it promises</h2><ul class="plain"><li>It lights, and never scores. Dignity is not a metric.</li><li>It asks about one field. It adds nothing new in the other eleven. Their ordinary duties still hold.</li><li>It lets you begin again without penalty.</li><li>It sends you out of itself: to your parish, your confessor, your friends and the poor.</li><li>It keeps your words on your own device.</li></ul>
      <h2 class="h2 mt">Your photographs</h2><p id="about-photos">Diary photographs are stored only in this browser on this device. They are not uploaded anywhere. If you clear this browser's data, they are gone, so keep a backup with photographs if they matter to you.</p>
      <h2 class="h2 mt">The Guide</h2><p>The Guide on this site follows fixed questions and is not an AI. Inside Claude, the same app can also draft with Claude if you allow it.</p><p>This app cannot see or change your Apple or Google calendar. It can hand your Rule to your calendar as a file.</p>
      <h2 class="h2 mt">What it must never become</h2><p>It is not a spiritual director, a confessor or a diagnosis. It cannot absolve, and it cannot discern a vocation. If you carry trauma, depression, addiction or disordered eating, please work with a qualified professional, and let this accompany that work.</p>
      <p>If the app ever feels like a judge and not a trellis, switch on floor mode, or close it for a season. The anchors are enough.</p>
      <h2 class="h2 mt">If you are in crisis</h2>${crisisNote()}
      <h2 class="h2 mt">The castle at the door</h2><p>Once a day, when you open the app, the Interior Castle is drawn: seven dwellings, and a small light walking inward to where the King dwells. It is after St Teresa of Avila, and it takes six seconds. Tap it to go in sooner.</p>
      <label class="check"><input type="checkbox" id="pref-castle" data-check="prefs.castle" ${state.prefs.castle ? "checked" : ""}><span>Show the castle each morning</span></label>
      <p><button class="link" data-act="castleopen">Watch it now</button></p>
      <h2 class="h2 mt">The eight colours</h2><p>${esc(IL.COLOUR_NOTE)}</p>${ringLegend()}
      <h2 class="h2 mt">A doorway, not a destination</h2><p>${esc(IL.COMMITMENTS.lede)}</p><p><button class="link" data-act="sub" data-s="doorway">Read the six commitments</button></p>
      <h2 class="h2 mt">On authority</h2><p>This app is a private work. It is not an official text of the Church, and it carries no imprimatur. Use it alongside a parish, a confessor and the sacraments, never in place of them.</p><p>It is meant to agree in every point with Sacred Scripture and the Magisterium, and it is submitted to the Church's judgement. Catechism numbers are given so that each claim can be checked.</p>
      <h2 class="h2 mt">Other apps</h2><p>The apps named under Companions are independent works. We are not affiliated with them, and their names belong to their owners.</p></div>
      <p class="creed">Come to him and be enlightened.</p>`;
  }

  /* ───────── the printed pages ───────── */
  function Book() {
    if (ui.printKind === "diary") return DiaryBook();
    if (ui.printKind === "icon") return IconBook();
    if (ui.printKind === "day" && G) return G.dayBook();
    const F = state.focus ? fieldById(state.focus.field) : null, c = state.church;
    const by = (cad) => state.rule.filter((r) => r.cadence === cad).map((r) => `<p>${esc([r.time, r.text].filter(Boolean).join("  "))}</p>`).join("");
    return `<div class="bp bcover"><p>A RULE OF LIFE</p><h1>Illuminated Life</h1><p><i>Be holy, for I am holy.</i></p><p><i>The beginning of eternal joy.</i></p><p><i>Receive, bless, spend, return.</i></p><p>${esc(fmt(new Date(), { day: "numeric", month: "long", year: "numeric" }))}</p></div>
      <div class="bp"><h2>My floor</h2>${state.floor.filter(Boolean).map((t, i) => `<p>${i + 1}. ${esc(t)}</p>`).join("")}
        <h2 style="margin-top:18pt">My rule of life</h2><h3>Each day</h3>${by("daily")}<h3>Each week</h3>${by("weekly")}<h3>Each month</h3>${by("monthly")}<h3>Each year</h3>${by("yearly")}
        <h3>In the Body</h3><p>Parish: ${esc(c.parish)}</p><p>Confession: ${esc(c.confession)}</p><p>Ahead of me: ${esc(c.ahead)}   Beside me: ${esc(c.beside)}   Behind me: ${esc(c.behind)}</p><p>Shown to: ${esc(c.shownTo)} ${esc(c.shownOn)}</p></div>
      <div class="bp"><h2>The fields, 0 to 7</h2>${F ? `<p><i>This season's field: ${esc(F.name)}</i></p>` : ""}
        <p class="bring rc-f0">${IL.CENTRE.name} · ${esc(IL.CENTRE.sub)} · 0</p>
          ${[fieldById("soul")].map((f) => { const r = state.fields[f.id]; return `<div class="ba bfield rc-f0"><h3><span class="bnum">${f.n}.</span> ${esc(f.name)} · ${LEVELS[r.level]}</h3>${MOVES.filter((m) => r[m.id]).map((m) => `<p><b>${m.name}.</b> ${esc(r[m.id])}</p>`).join("")}${r.act ? `<p><b>Next act.</b> ${esc(r.act)}</p>` : ""}</div>`; }).join("")}
        ${RINGS.map((R) => `<p class="bring">${R.name} · ${esc(R.sub)} · ${lower(R.says)} · ${R.hours}</p>
          ${FIELDS.filter((f) => f.ring === R.id).map((f) => { const r = state.fields[f.id]; return `<div class="ba bfield ${rc(f.id)}"><h3><span class="bnum">${f.n}.</span> ${esc(f.name)} · ${LEVELS[r.level]}</h3>${MOVES.filter((m) => r[m.id]).map((m) => `<p><b>${m.name}.</b> ${esc(r[m.id])}</p>`).join("")}${r.act ? `<p><b>Next act.</b> ${esc(r.act)}</p>` : ""}</div>`; }).join("")}`).join("")}</div>`;
  }

  /* ───────── render ─────────
     A re-render keeps the caret, the focused control and the scroll position.
     The entry animation plays only when go() moves to another screen. */
  const NAV = [["today", "Today", "calendar"], ["fields", "Fields", "grid"], ["rule", "Rule", "scroll"], ["diary", "Diary", "pen"], ["more", "More", "more"]];
  // Scan draws itself (js/scan.js) inside this empty room, in its own shadow root. It is opened from More and has no tab of its own.
  const Scan = () => `<section class="stack"><p><button class="link" data-act="tab" data-t="more">\u2190 More</button></p><h1 class="h1">Scan</h1><p class="lede">Bills, letters and receipts, made into a PDF and filed in the right album. The pictures stay on this device.</p><div id="scan"></div></section>`;
  const SCREENS = { today: Today, fields: Fields, rule: Rule, diary: Diary, scan: Scan, more: More };
  function focusKey(el) {
    if (!el || el === document.body || !root.contains(el)) return null;
    const k = { sel: null, s: null, e: null };
    if (el.id) k.sel = "#" + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id);
    else if (el.dataset && el.dataset.act) k.sel = Object.keys(el.dataset).map((n) => `[data-${n.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${cssq(el.dataset[n])}"]`).join("");
    try { if (typeof el.selectionStart === "number") { k.s = el.selectionStart; k.e = el.selectionEnd; } } catch (e) { /* this control has no caret */ }
    return k.sel ? k : null;
  }
  let batching = 0, drawLater = false;
  /* ───────── the chapel: the castle at the door, and the sticker shelf ─────────
     A sticker is given once, for a first. It records that something began; it measures nothing, and it is never taken away. */
  const stickerById = (id) => IL.STICKERS.find((k) => k.id === id);
  function stickerArt(k, size) {
    const f = fieldById(k.field), cls = f ? rc(f.id) : "rc-f0", px = size || 72;
    return `<span class="sticker ${cls}" style="--px:${px}px"><span class="sticker-paper"><span class="sticker-badge">${icon(k.icon, Math.round(px * 0.46))}</span></span></span>`;
  }
  function giveSticker(id) {
    const k = stickerById(id); if (!k || state.stickers[id]) return;
    state.stickers[id] = todayISO(); save();
    ui.stickerGift = id; render();
    clearTimeout(ui.stickerTimer); ui.stickerTimer = setTimeout(() => { ui.stickerGift = null; render(); }, 4200);
  }
  function stickerGift() {
    const k = ui.stickerGift && stickerById(ui.stickerGift); if (!k) return "";
    return `<div class="gift" role="status"><div class="gift-card">${stickerArt(k, 84)}<div><span class="rub">A sticker, for a first</span><b>${esc(k.name)}</b><p>${esc(k.line)}</p></div><button class="icobtn" data-act="giftclose" aria-label="Close">${icon("x", 18)}</button></div></div>`;
  }
  function Stickers() {
    const have = IL.STICKERS.filter((k) => state.stickers[k.id]), left = IL.STICKERS.length - have.length;
    return `<h1 class="h1">The sticker shelf</h1><p class="lede">Small gifts, never scores. Each is given once, for a first, and none is ever taken away.</p>
      <div class="pane pad shelf">${IL.STICKERS.map((k) => { const got = state.stickers[k.id];
        return `<div class="shelf-item ${got ? "" : "unlit"}">${stickerArt(k, 68)}<b>${esc(k.name)}</b><span>${got ? esc(prettyISO(got)) : "Not yet"}</span></div>`; }).join("")}</div>
      ${have.length ? `<div class="pane pad"><span class="rub">What they say</span>${have.map((k) => `<p class="shelf-line"><b>${esc(k.name)}.</b> ${esc(k.line)}</p>`).join("")}</div>` : ""}
      <p class="note">${left ? left + (left === 1 ? " sticker is" : " stickers are") + " still to come. They arrive by themselves: light a field, choose a season, write one evening, hand the Rule to your calendar." : "The shelf is full. Nothing more to collect; only the life itself."}</p>
      <p class="note">A sticker is not a reward for being good. It marks a beginning, the way a parish marks a baptism: once, gladly, and for ever.</p>`;
  }
  // The Interior Castle: shown once a day at the door, and whenever asked for. Tap anywhere to go in.
  const castleDue = () => state.prefs.castle && state.meta.castleSeen !== todayISO();
  function castleOverlay() {
    if (!ui.castle) return "";
    const C = IL.CASTLE;
    return `<div class="castle" id="castle" role="dialog" aria-label="${esc(C.title)}" data-act="castleclose"><div class="castle-in">
      <span class="rub">${esc(C.title)}</span>${C.svg()}
      <p class="castle-line">${esc(C.line)}</p><p class="castle-after">${esc(C.after)}</p>
      <p class="castle-tap">Tap to go in</p></div></div>`;
  }
  function openCastle() { ui.castle = true; render(); clearTimeout(ui.castleTimer); ui.castleTimer = setTimeout(closeCastle, 9000); }
  function closeCastle() { if (!ui.castle) return; clearTimeout(ui.castleTimer); ui.castle = false; state.meta.castleSeen = todayISO(); save(); render(); giveSticker("castle"); }
  function Doorway() {
    const C = IL.COMMITMENTS;
    return `<h1 class="h1">${esc(C.title)}</h1><p class="lede">${esc(C.lede)}</p>
      <div class="pane pad"><ol class="laws">${C.items.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join("")}</ol></div>
      <blockquote class="quote">${esc(C.close)}<cite>The Church and Internet, 2002, paraphrased</cite></blockquote>
      <p class="note">Shown to a priest before publication. If you are a priest or a pastor reading this and you see an error, write, and it will be corrected.</p>`;
  }

  function render(opts) {
    if (batching) { drawLater = true; return; } // IL.api.batch draws once, at the end
    const o = opts || {}, keep = focusKey(document.activeElement), y = window.scrollY;
    useCalendar();
    const today = litDay(todayISO()), tl = L.line(today);
    ph.need = {}; ph.want = [];
    // Half-written forms that are not saved state (a new ledger line, a goal, a grace) survive a redraw.
    const drafts = {}; if (!ui.dropDrafts) root.querySelectorAll("[data-draft]").forEach((n) => { if (n.id) drafts[n.id] = n.value; }); ui.dropDrafts = false;
    const screen = (SCREENS[ui.tab] || Today)();
    const pv = PhotoSheet(), still = pv ? " inert" : ""; // while a photograph is open, the page behind it is at rest
    root.innerHTML = `<header class="top"${still}>${PREVIEW ? `<span class="mark">Illuminated Life</span>` : `<a class="mark" href="index.html" title="About the book and the app">Illuminated Life</a>`}<button class="season-chip" data-act="sub" data-s="year" aria-label="Today: ${esc(L.lineText(today))}. Open the calendar"><span class="sc-text"><b>${bead(today.colour)}${esc(tl.title)}</b>${tl.sub ? `<span>${esc(tl.sub)}</span>` : ""}</span></button></header>
      <main class="body ${o.nav ? "rise" : ""} ${ui.tab === "more" && ["treasury", "buddy", "timeline", "healing"].includes(ui.sub) ? "wide" : ""}" id="main"${still}>${screen}<p class="foot-motto">Everything you hold, held as a gift.</p></main>
      <div class="toast" id="toast" role="status" ${ui.toast ? "" : "hidden"}>${esc(ui.toast || "")}</div>
      ${ui.updated && !ui.later.update ? `<div class="update" id="update" role="status"><span>Updated.</span><button class="link" data-act="reload">Reload</button><button class="link dim" data-act="later" data-k="update">Later</button></div>` : ""}
      <nav class="tabbar" aria-label="Sections"${still}>${NAV.map(([id, label, ic]) => `<button data-act="tab" data-t="${id}" ${ui.tab === id ? 'aria-current="page"' : ""}>${icon(ic, 22)}<span>${label}</span></button>`).join("")}</nav>
      ${ui.tab === "more" && ui.sub === "year" ? DaySheet() : ""}${pv}${stickerGift()}${castleOverlay()}
      <div class="book" aria-hidden="true">${Book()}</div>`;
    pTidy();
    Object.keys(drafts).forEach((id) => { const n = document.getElementById(id); if (n && n.hasAttribute("data-draft")) n.value = drafts[id]; });
    if (keep) {
      let el = null; try { el = root.querySelector(keep.sel); } catch (e) { /* the control is gone */ }
      if (el) {
        try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
        if (keep.s != null) { try { el.setSelectionRange(keep.s, keep.e); } catch (e) { /* not a text control */ } }
      }
    }
    if (!o.nav && window.scrollY !== y) window.scrollTo(0, y);
  }
  // Re-render while keeping one element at the same place on the screen (so opening a field does not jump).
  function renderAnchored(selector) {
    const before = root.querySelector(selector), top = before ? before.getBoundingClientRect().top : null;
    render();
    const after = root.querySelector(selector);
    if (after && top != null) { const dy = after.getBoundingClientRect().top - top; if (Math.abs(dy) > 1) window.scrollBy(0, dy); }
  }

  /* ───────── routes: #today, #fields, #rule, #diary, #more ───────── */
  function routeHash() {
    let h = ui.tab;
    if (ui.tab === "more" && ui.sub) h += "/" + ui.sub;
    if (ui.tab === "diary" && ui.diaryView === "examen") h += "/examen";
    return "#" + h;
  }
  function readHash() {
    const [t, s] = String(location.hash || "").replace(/^#/, "").split("/");
    if (!SCREENS[t]) return false;
    ui.tab = t; ui.sub = t === "more" && SUBS[s] ? s : null;
    if (t === "diary") ui.diaryView = s === "examen" ? "examen" : "diary";
    return true;
  }
  function pushRoute(replace) {
    if (PREVIEW) return;
    try { const h = routeHash(); if (location.hash !== h) history[replace ? "replaceState" : "pushState"](null, "", h); } catch (e) { /* history is not available here */ }
  }
  // The day may have turned while the app was open.
  function checkDay() {
    const t = todayISO(); if (t === ui.today) return false;
    ui.today = t; ui.day = null; ui.mem = {}; return true;
  }
  function go(tab, sub, opts) {
    checkDay();
    ui.tab = SCREENS[tab] ? tab : "today"; ui.sub = sub || null; ui.confirmFocus = null; ui.editRule = null; ui.calDay = null; ui.ico.view = null; ui.ico.del = false;
    ph.open = null; ph.opener = null; ph.confirm = false; ph.delDay = false; ph.msg = ""; ph.bk = null; if (!(ph.restore && ph.restore.busy)) ph.restore = null;
    if (ui.printing && ui.printKind === "diary") { ui.printing = false; ui.printKind = "rule"; } // some phones never say that printing is over; do not keep the printed pictures in hand
    if (ui.tab === "diary") { ui.day = null; ui.diaryView = "diary"; } // the Diary tab always opens on today's page
    if (G) G.onGo(ui.tab, ui.sub);
    render({ nav: true }); window.scrollTo(0, 0); pushRoute();
    // If the control that was pressed is gone, put focus on the new screen's heading.
    const h1 = root.querySelector("main h1");
    if (h1 && !root.contains(document.activeElement)) { h1.tabIndex = -1; try { h1.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } }
  }

  /* ───────── files ─────────
     On the site a file is saved by the browser. In the hosted preview the page cannot save files itself:
     there it asks the host (the "downloads" capability) and the person confirms each save. If the host
     offers nothing, the save buttons are not drawn at all. */
  const caps = { downloads: null, sample: null, images: null };
  if (PREVIEW && window.claude && typeof window.claude.use === "function") {
    ["downloads", "sample"].forEach((name) => {
      try { Promise.resolve(window.claude.use(name)).then((c) => { if (c) { caps[name] = c; render();
        if (name === "sample" && typeof c.limits === "function") c.limits().then((l) => { if (l && l.images) { caps.images = l.images; render(); } }, () => {}); } }, () => {}); } catch (e) { /* not offered here */ }
    });
  }
  const canSave = () => !PREVIEW || !!caps.downloads;
  function download(name, text, mime) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  // One file inside a plain zip, stored and not compressed. The preview host does not accept calendar files, but it accepts a zip.
  function zipOne(name, text) {
    const enc = new TextEncoder(), data = enc.encode(text), fn = enc.encode(name), now = new Date();
    let crc = -1; for (let i = 0; i < data.length; i++) { crc ^= data[i]; for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1)); } crc = ~crc >>> 0;
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const out = new Uint8Array(30 + fn.length + data.length + 46 + fn.length + 22), v = new DataView(out.buffer); let p = 0;
    const u16 = (n) => { v.setUint16(p, n, true); p += 2; }, u32 = (n) => { v.setUint32(p, n >>> 0, true); p += 4; }, put = (b) => { out.set(b, p); p += b.length; };
    u32(0x04034b50); u16(20); u16(0x0800); u16(0); u16(time); u16(date); u32(crc); u32(data.length); u32(data.length); u16(fn.length); u16(0); put(fn); put(data);
    const central = p;
    u32(0x02014b50); u16(20); u16(20); u16(0x0800); u16(0); u16(time); u16(date); u32(crc); u32(data.length); u32(data.length); u16(fn.length); u16(0); u16(0); u16(0); u16(0); u32(0); u32(0); put(fn);
    const size = p - central;
    u32(0x06054b50); u16(0); u16(0); u16(1); u16(1); u32(size); u32(central); u16(0);
    return out;
  }
  // Saves one file. Resolves true when it was saved, false when it was not. It never throws.
  // text is a string, or a Blob (the backup with photographs is put together as one, to spare memory).
  function saveFile(name, text, mime) {
    if (!PREVIEW) { try { download(name, text, mime); return Promise.resolve(true); } catch (e) { flash("Not saved"); return Promise.resolve(false); } }
    if (!caps.downloads) return Promise.resolve(false);
    const ics = /\.ics$/i.test(name);
    let job;
    try { job = Promise.resolve(text instanceof Blob ? text.text() : text).then((body) => caps.downloads.save(ics ? { filename: name.replace(/\.ics$/i, ".zip"), data: zipOne(name, body) } : { filename: name, data: body })); } catch (e) { job = Promise.reject(e); }
    return job.then(() => true, (e) => {
      const code = e && e.code;
      if (["unavailable", "not_granted", "capability_disabled", "capability_removed"].includes(code)) { caps.downloads = null; render(); } // saving is not possible in this view
      flash("Not saved"); return false;
    });
  }
  // RFC 5545: CRLF line ends, lines folded at 75 octets, text escaped.
  function icsFold(line) {
    const enc = window.TextEncoder ? new TextEncoder() : null, size = (ch) => (enc ? enc.encode(ch).length : 3);
    const out = []; let cur = "", n = 0;
    for (const ch of line) { const b = size(ch); if (n + b > 75) { out.push(cur); cur = " " + ch; n = 1 + b; } else { cur += ch; n += b; } }
    out.push(cur); return out.join("\r\n");
  }
  const icsText = (s) => String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  const ICS_WD = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"], WDN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const ymd = (d) => L.iso(d).replace(/-/g, "");
  const icsStamp = () => new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const normTitle = (s) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  // The weekday a weekly practice falls on: the one chosen, or one named in its words ("Sunday Mass"), or the day of rest. Null if none.
  function ruleWeekday(r) {
    if (!r || r.cadence !== "weekly") return null;
    if (Number.isInteger(r.weekday)) return r.weekday;
    const named = WDN.findIndex((n) => r.text.toLowerCase().includes(n)); if (named >= 0) return named;
    return /\bday of rest\b/i.test(r.text) ? state.day.restDay : null;
  }
  // One event, as lines. o: { uid, date, time, minutes, rrule, summary, description, url, alarm }. Without a time it is a whole day.
  function icsEvent(o, stamp) {
    const out = ["BEGIN:VEVENT", "UID:" + o.uid + "@illuminated-life", "DTSTAMP:" + stamp];
    if (isTime(o.time)) out.push("DTSTART:" + ymd(o.date) + "T" + o.time.replace(":", "") + "00", "DURATION:PT" + (o.minutes >= 60 && o.minutes % 60 === 0 ? o.minutes / 60 + "H" : (o.minutes || 15) + "M"));
    else out.push("DTSTART;VALUE=DATE:" + ymd(o.date));
    if (o.rrule) out.push("RRULE:" + o.rrule);
    out.push("SUMMARY:" + icsText(o.summary));
    if (o.description) out.push("DESCRIPTION:" + icsText(o.description));
    if (o.url) out.push("URL:" + String(o.url).replace(/[\r\n]/g, ""));
    out.push("TRANSP:TRANSPARENT");
    if (isTime(o.time) && Number.isInteger(o.alarm)) out.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(o.summary), "TRIGGER:-PT" + o.alarm + "M", "END:VALARM");
    out.push("END:VEVENT"); return out;
  }
  const icsWrap = (name, events) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Illuminated Life//Rule of Life//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + icsText(name)].concat(events, ["END:VCALENDAR"]).map(icsFold).join("\r\n") + "\r\n";
  // When, and how often, a practice lands in the calendar. Dates that nobody chose are taken from the day the Rule
  // was first handed over (meta.calStart), so that a second export says the same thing as the first.
  function ruleSchedule(r) {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const anchor = isISO(state.meta.calStart) ? fromISO(state.meta.calStart) : today;
    if (r.cadence === "weekly") {
      const chosen = ruleWeekday(r), wd = chosen == null ? anchor.getDay() : chosen;
      return { date: L.shift(today, (wd - today.getDay() + 7) % 7), rrule: "FREQ=WEEKLY;BYDAY=" + ICS_WD[wd] };
    }
    if (r.cadence === "monthly") {
      if (/^confession\b/.test(normTitle(r.text))) return confessionSchedule();
      const dom = Math.min(anchor.getDate(), 28); // a day every month has
      let date = new Date(today.getFullYear(), today.getMonth(), dom); if (date < today) date = new Date(today.getFullYear(), today.getMonth() + 1, dom);
      return { date, rrule: "FREQ=MONTHLY;BYMONTHDAY=" + dom };
    }
    if (r.cadence === "yearly") {
      const m = anchor.getMonth(), dom = m === 1 && anchor.getDate() === 29 ? 28 : anchor.getDate();
      let date = new Date(today.getFullYear(), m, dom); if (date < today) date = new Date(today.getFullYear() + 1, m, dom);
      return { date, rrule: "FREQ=YEARLY;BYMONTH=" + (m + 1) + ";BYMONTHDAY=" + dom };
    }
    return { date: today, rrule: "FREQ=DAILY" };
  }
  // Confession, at the interval set under "In the Body": a whole-day reminder on a Saturday, to be moved to the parish's own time.
  function confessionSchedule() {
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const anchor = isISO(state.meta.calStart) ? fromISO(state.meta.calStart) : today, every = state.church.confession;
    const sat = (d) => L.shift(d, (6 - d.getDay() + 7) % 7);
    if (every === "every two weeks") {
      let date = sat(anchor); while (date < today) date = L.shift(date, 14);
      return { date, rrule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=SA" };
    }
    const step = every === "each season" ? 3 : every === "every two months" ? 2 : 1;
    let k = 0, date = sat(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
    while (date < today && k < 600) { k += step; date = sat(new Date(anchor.getFullYear(), anchor.getMonth() + k, 1)); }
    return { date, rrule: "FREQ=MONTHLY;" + (step > 1 ? "INTERVAL=" + step + ";" : "") + "BYDAY=1SA" };
  }
  // What the calendar file holds, as plain objects. The screen "Into my calendar" lists them; makeICS writes them.
  function calendarEvents(opts) {
    const o = opts || {}, now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), list = [];
    const anchor = isISO(state.meta.calStart) ? fromISO(state.meta.calStart) : today;
    let confessed = false;
    state.rule.forEach((r, i) => {
      const s = ruleSchedule(r), c = companionOf(r), conf = r.cadence === "monthly" && /^confession\b/.test(normTitle(r.text)); if (conf) confessed = true;
      list.push({ uid: /^[a-z0-9]{1,16}$/i.test(r.id) ? r.id : "r" + i, kind: "practice", field: canonField(r.field) || "soul", cadence: r.cadence, date: s.date, time: conf ? "" : r.time, minutes: /\bhour\b/i.test(r.text) ? 60 : 15, rrule: s.rrule,
        summary: r.text, description: conf ? [r.note, "A reminder. Move it to the time your parish hears confessions."].filter(Boolean).join(" ") : r.note, url: c ? c.url : "", alarm: r.cadence === "daily" ? 5 : 10 });
    });
    if (!confessed) { const s = confessionSchedule();
      list.push({ uid: "confession", kind: "confession", field: "soul", date: s.date, rrule: s.rrule, summary: "Confession", description: "A reminder, " + state.church.confession + ". Move it to the time your parish hears confessions." }); }
    // The season review: about ninety days after the season began, and every ninety days after that.
    const F = state.focus ? fieldById(state.focus.field) : null; let rv = L.shift(F ? fromISO(state.focus.since) : anchor, 90), guard = 0;
    while (rv < today && guard++ < 400) rv = L.shift(rv, 90);
    list.push({ uid: "seasonreview", kind: "review", field: F ? F.id : "soul", date: rv, rrule: "FREQ=DAILY;INTERVAL=90", summary: "Season review: walk the fields, 0 to 7",
      description: (F ? "This season's field: " + F.n + " " + F.name + ". " : "") + "Give thanks, look again at the eight, and ask which field is next." });
    const be = buddyEvent(); if (be) list.push(be); // the calls with the accountability buddy
    if (isISO(state.steward.baptism)) { // the anniversary of Baptism, every year, as a whole day
      const [, bm, bd0] = state.steward.baptism.split("-").map(Number), bd = bm === 2 && bd0 === 29 ? 28 : bd0;
      let when = new Date(now.getFullYear(), bm - 1, bd); if (L.iso(when) < L.iso(now)) when = new Date(now.getFullYear() + 1, bm - 1, bd);
      list.push({ uid: "baptism", kind: "baptism", field: "soul", date: when, rrule: "FREQ=YEARLY;BYMONTH=" + bm + ";BYMONTHDAY=" + bd, summary: "The anniversary of my Baptism", description: "Give thanks, and renew the promises of Baptism." });
    }
    if (o.feasts) { // the principal feasts of the twelve months ahead: single whole days, nothing repeating
      const from = L.iso(today), to = L.iso(L.shift(today, 365));
      L.principal(today.getFullYear()).concat(L.principal(today.getFullYear() + 1)).filter((f) => f.date >= from && f.date < to)
        .forEach((f) => list.push({ uid: "feast" + f.date.replace(/-/g, ""), kind: "feast", field: "soul", date: fromISO(f.date), summary: f.name, description: "From the calendar of Illuminated Life. Your diocese may keep this day differently." }));
    }
    return list;
  }
  function makeICS(opts) { const stamp = icsStamp(); return icsWrap("Illuminated Life", calendarEvents(opts).reduce((all, e) => all.concat(icsEvent(e, stamp)), [])); }
  // The same events, one file for each field that has any: "0 Soul and Holiness.ics", "3 Home and Stewardship.ics", and so on.
  // Each file names its calendar after the field, so the events land in the matching calendar on the phone.
  function makeICSByField(opts) {
    const stamp = icsStamp(), ev = calendarEvents(opts);
    return FIELDS.map((f) => { const mine = ev.filter((e) => (e.field || "soul") === f.id); if (!mine.length) return null;
      const name = f.n + " " + f.name; return { name: name + ".ics", text: icsWrap(name, mine.reduce((all, e) => all.concat(icsEvent(e, stamp)), [])) }; }).filter(Boolean);
  }
  function exportCalendarByField() {
    if (!canSave()) return Promise.resolve(false);
    if (!isISO(state.meta.calStart)) { state.meta.calStart = todayISO(); save(); writeNow(); }
    const files = makeICSByField({ feasts: state.prefs.icsFeasts });
    return files.reduce((p, f) => p.then((ok) => saveFile(f.name, f.text, "text/calendar;charset=utf-8").then((k) => ok && k)), Promise.resolve(true))
      .then((ok) => { if (ok) giveSticker("calendar"); if (ok) flash(files.length + (files.length === 1 ? " file saved. " : " files saved. ") + "Open each one and choose the calendar with the same number."); return ok; });
  }
  // Hands the whole Rule to the calendar as one file. The first time, today is remembered as the day the dates are counted from.
  function exportCalendar() {
    if (!canSave()) return Promise.resolve(false);
    if (!isISO(state.meta.calStart)) { state.meta.calStart = todayISO(); save(); writeNow(); } // written at once: the file about to be saved depends on it
    return saveFile("illuminated-life.ics", makeICS({ feasts: state.prefs.icsFeasts }), "text/calendar;charset=utf-8").then((ok) => { if (ok) giveSticker("calendar"); if (ok) flash(PREVIEW ? "Saved as a zip. Open it, then open the calendar file inside." : "Calendar file saved. Open it to add your Rule."); return ok; });
  }
  // A backup is checked and normalised before anything is stored. A bad file changes nothing.
  function restore(text) {
    let data = null;
    try { data = JSON.parse(String(text || "").trim()); } catch (e) { data = null; }
    const ok = data && typeof data === "object" && !Array.isArray(data) && ["fields", "rule", "journal", "diary"].some((k) => data[k] && typeof data[k] === "object");
    if (!ok) return flash("That is not a backup from this app. Nothing was changed.");
    let next; try { next = normalise(data); JSON.stringify(next); } catch (e) { return flash("That backup could not be read. Nothing was changed."); }
    const named = photoIds(next), mine = photoIds(state);
    if (!PHOTOS || ph.ok !== true || (!named.length && !mine.length)) { if (adopt(next)) { go("today"); flash("Restored"); } return; }
    // Photographs are involved, in the file or on this device: say what will happen, and wait for a yes.
    const pics = data.photographs && typeof data.photographs === "object" && !Array.isArray(data.photographs) ? data.photographs : {}, files = {};
    named.forEach((id) => { if (Object.prototype.hasOwnProperty.call(pics, id) && typeof pics[id] === "string") files[id] = pics[id]; });
    PHOTOS.list().then((rows) => new Set(rows.map((r) => r.id)), () => new Set()).then((here) => {
      ph.restore = Object.assign({ next, files, here, busy: false, inFile: Object.keys(files).length }, restorePlan(next, (id) => files[id] != null || here.has(id), here));
      render(); const y = root.querySelector('[data-act="restoreyes"]'); focusOn(y); if (y) y.scrollIntoView({ block: "nearest" });
    });
  }
  // Puts a checked and normalised state in place of the present one. False if it could not be written; then nothing has changed.
  function adopt(next) {
    clearTimeout(saveTimer); dirty = false; unreadable = null;
    try { localStorage.setItem(KEY, JSON.stringify(next)); storageOK = true; }
    catch (e) { flash("Could not save on this device. Nothing was changed."); return false; }
    state = next; stateRead = true; loadFailed = false; ui.open = null; ui.day = null; ui.mem = {}; icoReset(); return true;
  }
  // What a restore does with photographs. has(id): a picture for this id will be there, from the file or from this device.
  //   A photograph the backup names is kept if its picture will be there.
  //   A photograph on this device stays with its day if the backup has that day, and there is room.
  //   A photograph on this device whose day is not in the backup is removed.
  function restorePlan(next, has, here) {
    const lists = {}, used = {}; let lost = 0, stay = 0, gone = 0;
    Object.keys(next.journal).forEach((k) => { lists[k] = (next.journal[k].photos || []).filter((p) => { if (has(p.id)) { used[p.id] = true; return true; } lost++; return false; }); });
    Object.keys(state.journal).forEach((k) => { (state.journal[k].photos || []).forEach((p) => {
      if (!here.has(p.id)) return;
      if (used[p.id]) { stay++; return; }
      if (lists[k] && lists[k].length < PHOTO_MAX) { lists[k].push({ id: p.id, caption: p.caption }); used[p.id] = true; stay++; } else gone++;
    }); });
    return { lists, lost, stay, gone };
  }
  function restoreWords(R) {
    const say = ["This replaces the words on this device with the backup."];
    say.push(R.inFile ? "The file holds " + nPhotos(R.inFile) + ". " + (R.inFile === 1 ? "It is put back with its day." : "They are put back with their days.") : "Photographs are not in this file.");
    if (R.stay) say.push(nPhotos(R.stay) + " on this device " + (R.stay === 1 ? "stays with its day." : "stay with their days."));
    if (R.gone) say.push(nPhotos(R.gone) + " on this device " + (R.gone === 1 ? "belongs to a day that is not in the backup, and will be removed." : "belong to days that are not in the backup, and will be removed."));
    if (R.lost) say.push(nPhotos(R.lost) + " named in the backup " + (R.lost === 1 ? "is" : "are") + " not in the file and not on this device, and will be left out.");
    return say.join(" ");
  }
  // Every photograph in the file is checked, opened as a picture and written out afresh before anything is stored.
  // The pictures go in together, then the words. If either cannot be written, nothing has changed.
  async function restoreWithPhotos() {
    const R = ph.restore; if (!R || R.busy || !PHOTOS) return;
    R.busy = true; render();
    const recs = [], dayOf = {}; let bad = 0;
    Object.keys(R.next.journal).forEach((k) => (R.next.journal[k].photos || []).forEach((p) => { dayOf[p.id] = k; }));
    for (const id of Object.keys(R.files)) {
      try { const made = await PHOTOS.process(PHOTOS.fromDataURL(R.files[id]), { keep: true }); recs.push({ id, day: dayOf[id], blob: made.blob, thumb: made.thumb, w: made.w, h: made.h, type: "image/jpeg", created: Date.now() }); }
      catch (e) { bad++; }
      R.files[id] = null;
    }
    let here = R.here; try { here = new Set((await PHOTOS.list()).map((r) => r.id)); } catch (e) { /* use what was seen before */ }
    const read = {}; recs.forEach((r) => { read[r.id] = true; });
    const plan = restorePlan(R.next, (id) => read[id] || here.has(id), here);
    let next = JSON.parse(JSON.stringify(R.next));
    Object.keys(next.journal).forEach((k) => { if (plan.lists[k] && plan.lists[k].length) next.journal[k].photos = plan.lists[k]; else delete next.journal[k].photos; });
    next = normalise(next);
    const done = (msg) => { ph.restore = null; render(); if (msg) flash(msg); };
    try { await PHOTOS.putAll(recs); }
    catch (e) { return done(PHOTOS.isQuota(e) ? "There is no room left in this browser for the photographs. Nothing was changed." : "The photographs could not be saved in this browser. Nothing was changed."); }
    if (!adopt(next)) { PHOTOS.remove(recs.map((r) => r.id).filter((id) => !here.has(id))).catch(() => {}); return done(""); }
    const keep = new Set(photoIds(next)), drop = Array.from(here).concat(recs.map((r) => r.id)).filter((id, i, all) => !keep.has(id) && all.indexOf(id) === i);
    if (drop.length) PHOTOS.remove(drop).catch(() => {});
    pForget(); ph.restore = null; go("today");
    flash("Restored" + (recs.length ? ", with " + nPhotos(recs.length) : "") + (bad ? ". " + nPhotos(bad) + " could not be read" : ""));
  }
  function markBackup() { state.meta.lastBackup = new Date().toISOString(); save(); const el = document.getElementById("last-backup"); if (el) el.textContent = "Last backup: " + fmt(new Date(), { day: "numeric", month: "long", year: "numeric" }); }
  function setFocusField(f) { state.focus = { field: f.id, since: todayISO() }; ui.confirmFocus = null; delete ui.later.season; save(); render(); giveSticker("season"); flash(f.name + " is your field for this season"); }

  /* ───────── the calendar: focus and keys ───────── */
  function focusDay(isoDate) {
    const b = root.querySelector(`.calday[data-d="${cssq(isoDate)}"]`) || root.querySelector(`.drow[data-d="${cssq(isoDate)}"]`);
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } b.scrollIntoView({ block: "nearest" }); }
  }
  function closeSheet() {
    if (!ui.calDay) return;
    const back = ui.calOpener, d = ui.calDay; ui.calDay = null; ui.calOpener = null; render();
    let el = null; try { el = back && root.querySelector(back.sel); } catch (e) { /* the opener is gone */ }
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } else focusDay(d);
  }
  // Arrow keys walk the month grid; Page Up and Page Down change the month; Escape closes the day.
  root.addEventListener("keydown", (e) => {
    if (ph.open) return; // the larger view of a photograph has its own keys
    if (ui.calDay) {
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
      if (e.key === "Tab") { // keep the focus inside the open sheet
        const sh = document.getElementById("daysheet"); if (!sh) return;
        const f = sh.querySelectorAll("button"), first = f[0], last = f[f.length - 1], a = document.activeElement;
        if (e.shiftKey && (a === first || a === sh)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
        else if (!sh.contains(a)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    const el = e.target; if (!el.classList || !el.classList.contains("calday") || e.altKey || e.ctrlKey || e.metaKey) return;
    const cur = fromISO(el.dataset.d), dow = (cur.getDay() + 6) % 7;
    let next = null;
    if (e.key === "ArrowLeft") next = L.shift(cur, -1); else if (e.key === "ArrowRight") next = L.shift(cur, 1);
    else if (e.key === "ArrowUp") next = L.shift(cur, -7); else if (e.key === "ArrowDown") next = L.shift(cur, 7);
    else if (e.key === "Home") next = L.shift(cur, -dow); else if (e.key === "End") next = L.shift(cur, 6 - dow);
    else if (e.key === "PageUp" || e.key === "PageDown") { const n = e.key === "PageUp" ? -1 : 1, last = new Date(cur.getFullYear(), cur.getMonth() + n + 1, 0).getDate(); next = new Date(cur.getFullYear(), cur.getMonth() + n, Math.min(cur.getDate(), last)); }
    if (!next || next.getFullYear() < 1970 || next.getFullYear() > 2200) return;
    e.preventDefault();
    ui.calFocus = L.iso(next); ui.cal = { y: next.getFullYear(), m: next.getMonth() };
    render(); focusDay(ui.calFocus);
  });

  /* ───────── The Icon Screen: a mirror in five panels ─────────
     The words and the scoring are in js/icons.js. Here are only the screens.
     Answers to panels I, II, III and V are kept as a draft, so a sitting can be paused.
     Answers to the Shadow Panel are held in ui.ico.shadow, in memory, and are never written anywhere.
     Its one-line result is stored only if the person ticks the box. */
  const icoLatest = () => (state.icono.results.length ? state.icono.results[state.icono.results.length - 1] : null);
  const icoPanelOf = (step) => Math.max(0, Math.min(4, Number(String(step).slice(1)) - 1));
  const icoFind = (list, id) => list.find((x) => x.id === id);
  const icoVice = (dr) => ui.ico.shadow.vice || (dr && dr.vice) || "";
  const glyph = (id, size = 44) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONO.glyphs[id] || ""}</svg>`;
  // The order in which answers are shown. It is fixed, so the screen is the same every time, but it is not the order of the scoring.
  const DWELL_ORDER = [[2, 0, 4, 1, 3], [1, 3, 0, 2], [3, 0, 2, 1], [0, 2, 1, 3], [2, 3, 0, 1], [1, 0, 3, 2]];
  const turned = (n, by) => Array.from({ length: n }, (_, i) => (i + by) % n);

  function icoHead(step) {
    const i = icoPanelOf(step), P = ICONO.panels[i], shows = step[0] === "r";
    return `<p class="rub icoprog" id="ico-progress">Panel ${P.n} of V · ${esc(P.name)}</p>
      <div class="icobar" aria-hidden="true">${ICONO.panels.map((_, k) => `<i class="${k < i || (k === i && shows) ? "done" : k === i ? "now" : ""}"></i>`).join("")}</div>
      <h1 class="h1">${esc(P.name)}</h1>
      ${shows ? `<p class="sub">${esc(P.asks)}. What this panel shows, for now.</p>` : `<p class="lede">${esc(P.lede)}</p>`}`;
  }
  function icoFoot(next, extra) {
    return `${ui.ico.del === "draft" ? `<div class="confirm" role="group" aria-label="Discard this sitting"><p>Discard this sitting? The answers so far are removed from this device.</p>
        <div class="btnrow"><button class="gold-btn" data-act="icodiscard2">Yes, discard it</button><button class="pill" data-act="icokeepgoing">Keep going</button></div></div>` : ""}
      <div class="btnrow mt icofoot"><button class="pill" data-act="icoback">Back</button>${extra || ""}<button class="gold-btn" data-act="iconext">${next}</button></div>
      <p class="note">You can stop at any point. Your place is kept on this device.</p><button class="link quiet" data-act="icodiscard">Discard this sitting</button>`;
  }
  const icoOpt = (kind, i, k, value, checked, text) => `<label class="opt"><input type="radio" id="ico-${kind}-${i}-${k}" name="ico-${kind}-${i}" value="${esc(value)}" data-ico="${kind}" data-i="${i}" ${checked ? "checked" : ""}><span>${esc(text)}</span></label>`;
  const icoQ = (kind, i, text, opts, cls = "") => `<fieldset class="pane q" id="q-${kind}-${i}"><legend><span class="qn" aria-hidden="true">${i + 1}</span><span>${esc(text)}</span></legend><div class="opts ${cls}">${opts}</div></fieldset>`;

  function lampsRow(levels) {
    const part = { dormant: 0.12, steady: 0.5, awake: 1 };
    return `<ul class="lamps7" aria-label="The seven lamps">${ICONO.gifts.map((g) => { const st = icono.lampState(levels[g.id]);
      return `<li class="l-${st}"><span class="lampwrap">${badge("flame", st === "awake")}<svg class="lamp" viewBox="0 0 44 44" aria-hidden="true"><circle class="lt" cx="22" cy="22" r="20"/><circle class="lp" cx="22" cy="22" r="20" style="stroke-dashoffset:${(125.6 - 125.6 * part[st]).toFixed(1)}"/></svg></span><b>${esc(g.name)}</b><span>${esc(ICONO.lamps.states[st])}</span></li>`; }).join("")}</ul>`;
  }

  function IcoIntro() {
    const I = ICONO.intro, last = icoLatest(), soon = last && L.daysBetween(fromISO(last.date), new Date()) < 183;
    return `<h1 class="h1">${esc(I.title)}</h1><p class="lede">${esc(I.lede)}</p>
      <div class="prose">${I.text.map((t) => `<p>${esc(t)}</p>`).join("")}</div>
      <div class="pane pad"><span class="rub">Five panels</span><ol class="panels">${ICONO.panels.map((P) => `<li><span class="pn">${P.n}</span><span><b>${esc(P.name)}</b><span>${esc(P.asks)}</span></span></li>`).join("")}</ol>
        <p class="note">${esc(I.order)}</p></div>
      ${soon ? `<div class="pane lit pad" id="ico-soon"><span class="rub">A gentle word</span><p class="sub">You last sat with this on ${esc(prettyISO(last.date))}. Once a year is enough. A mirror looked into too often shows only the looking. You may still go on.</p></div>` : ""}
      <div class="pane quiet pad center"><span class="rub">Before you begin</span><p class="vtext sm center">${esc(I.prayer)}</p></div>
      <div class="btnrow"><button class="gold-btn" data-act="icostart">Begin with Panel I</button>${last ? `<button class="pill" data-act="icohome">Back to my result</button>` : ""}</div>
      <p class="note">Everything stays on this device. Nothing is sent anywhere. You can pause between panels and come back.</p>`;
  }

  function IcoStep(dr) {
    if (dr.step === "r4" && !icoVice(dr)) dr.step = "p4"; // the Shadow answers did not survive a reload, by design
    const step = dr.step, D = ICONO.dwelling, Lm = ICONO.lamps, Sh = ICONO.shadow, Th = ICONO.threshold;
    let h = icoHead(step);
    if (step === "p1") {
      h += D.questions.map((q, i) => icoQ("d", i, q.q, DWELL_ORDER[i].map((k) => icoOpt("d", i, k, k, dr.d[i] === k, q.a[k][0])).join(""))).join("") + icoFoot("See what this shows");
    } else if (step === "r1") {
      const res = icono.dwelling(dr.d), B = D.bands[res.band];
      h += `<div class="pane lit pad"><span class="rub">${esc(D.lead)}</span><h2 class="h2">${esc(B.name)}</h2><p class="sub">${esc(B.dwellings)}</p><p class="mt">${esc(B.about)}</p><p class="telos">${esc(B.counsel)}</p></div>
        <p class="note">${esc(D.notRank)}</p><p class="note">${esc(D.further)}</p>
        <p class="care">${esc(D.safety)}</p>${crisisNote()}` + icoFoot("Go on to Panel II");
    } else if (step === "p2") {
      h += Lm.statements.map(([, text], i) => icoQ("l", i, text, ICONO.scale.map((label, k) => icoOpt("l", i, k, k, dr.l[i] === k, label)).join(""), "scale")).join("") + icoFoot("See what this shows");
    } else if (step === "r2") {
      const res = icono.lamps(dr.l), name = (id) => icoFind(ICONO.gifts, id).name;
      h += `<div class="pane quiet pad">${lampsRow(res.levels)}</div>
        ${res.awake.length ? `<div class="pane pad"><span class="rub">Awake</span><p class="telos">${res.awake.map((id) => esc(name(id))).join(" · ")}</p>${res.awake.map((id) => `<p class="sub"><b>${esc(name(id))}.</b> ${esc(icoFind(ICONO.gifts, id).is)}</p>`).join("")}</div>` : `<p class="note">${esc(Lm.noneAwake)}</p>`}
        <div class="pane lit pad"><span class="rub">Dormant</span><p>${esc(Lm.teaching)}</p>
          ${res.dormant.length ? `<ul class="petitions">${res.dormant.map((id) => `<li><b>${esc(name(id))}</b><span class="pray">${esc(icoFind(ICONO.gifts, id).petition)}</span></li>`).join("")}</ul>` : `<p class="sub">${esc(Lm.noneDormant)}</p>`}</div>
        <p class="note">The seven gifts of the Holy Spirit: ${esc(ICONO.panels[1].ref)}. A lamp here records what you said about your days. It does not measure grace.</p>` + icoFoot("Go on to Panel III");
    } else if (step === "p3") {
      h += `<div class="scenes" role="group" aria-label="Twelve scenes. Choose four.">${ICONO.scenes.map((sc) => `<label class="scene"><input type="checkbox" id="ico-s-${sc.id}" data-ico="s" value="${esc(sc.id)}" ${dr.s.includes(sc.id) ? "checked" : ""}><span class="glyph">${glyph(sc.id)}</span><span class="sct"><b>${esc(sc.title)}</b><em>${esc(sc.ref)}</em><span>${esc(sc.text)}</span></span></label>`).join("")}</div>
        <p class="note center" id="ico-count" role="status">${dr.s.length} of ${ICONO.icon.pick} chosen</p>` + icoFoot("See what this shows");
    } else if (step === "r3") {
      const res = icono.charisms(dr.s);
      h += `<div class="chosen" aria-hidden="true">${dr.s.map((id) => `<span class="glyph">${glyph(id, 36)}</span>`).join("")}</div>
        ${res.top.map((id) => { const c = icoFind(ICONO.charisms, id); return `<div class="pane pad"><span class="rub">A charism to test</span><h2 class="h2">${esc(c.name)}${c.also ? `<span class="ringsub"> · ${esc(c.also)}</span>` : ""}</h2>
          <ul class="quest">${c.forms.map((f) => `<li>${esc(f)}</li>`).join("")}</ul><p class="oblige"><b>${esc(ICONO.icon.lead)}</b> ${esc(c.offer)}</p></div>`; }).join("")}
        <div class="pane lit pad"><p class="telos">${esc(ICONO.icon.test)}</p><p class="vref">${esc(ICONO.icon.ref)}</p></div>
        <p class="note">You chose scenes, and the scenes lean toward gifts. That leaning is a guess. The Church tests charisms by their fruit and by her pastors, not by attraction alone.</p>` + icoFoot("Go on to Panel IV");
    } else if (step === "p4") {
      h += `<div class="pane quiet pad"><p class="sub">${esc(Sh.skip)}</p><p class="note mt"><b>${esc(Sh.private)}</b></p><div class="btnrow mt"><button class="pill" data-act="icoskip">Skip this panel</button></div></div>
        ${Sh.scenarios.map((sc, i) => icoQ("x", i, sc.q, turned(sc.a.length, i * 2).map((k) => icoOpt("x", i, k, sc.a[k][0], ui.ico.shadow.a[i] === sc.a[k][0], sc.a[k][1])).join("") + icoOpt("x", i, "none", "", false, "None of these."))).join("")}` + icoFoot("See what this shows", `<button class="pill" data-act="icoskip">Skip</button>`);
    } else if (step === "r4") {
      const v = icoVice(dr), V = icoFind(ICONO.vices, v), l = icono.lamps(dr.l), c = icono.charisms(dr.s);
      const pair = l && c ? icono.pairing(v, { lamps: l.levels, charisms: c.top }) : null, F = fieldById(V.practice.field);
      h += `<div class="pane pad"><span class="rub">${esc(Sh.lead)}</span><h2 class="h2">${esc(V.name)}</h2><p class="sub">${esc(V.is)}</p>
          <p class="mt"><span class="rub inl">The opposite virtue</span>${esc(V.virtue)}</p>
          <p class="telos">${esc(V.practice.title)}.</p><p class="note">One small practice of ${esc(lower(V.virtue))}, in the field of ${fname(F)}. Small is the point.</p></div>
        <div class="pane lit pad"><p>${esc(Sh.teaching)}</p>${pair ? `<p class="sub"><b>A likely pairing: ${esc(pair.name)} and ${esc(lower(V.name))}.</b> ${esc(pair.text)}</p>` : ""}</div>
        <p class="gently">${esc(Sh.gently)}</p>
        <div class="pane pad"><label class="check"><input type="checkbox" id="ico-keep" data-ico="keep" ${dr.vice ? "checked" : ""}><span>${esc(Sh.keep)}</span></label><p class="note">${esc(Sh.keepNote)}</p></div>` + icoFoot("Go on to Panel V");
    } else if (step === "p5") {
      h += Th.questions.map((q, i) => icoQ("t", i, q.q, turned(7, i * 3).map((k) => icoOpt("t", i, k, ICONO.registers[k].id, dr.t[i] === ICONO.registers[k].id, q.a[k])).join(""))).join("") + icoFoot("See what this shows");
    } else if (step === "r5") {
      const res = icono.threshold(dr.t);
      h += res.top.map((id, n) => { const R = icoFind(ICONO.registers, id); return `<div class="pane pad"><span class="rub">${n === 0 ? "The likeliest register" : "And close beside it"}</span><h2 class="h2">${esc(R.name)}</h2><p>${esc(R.is)}</p>
          <dl class="facts"><div><dt>A patron</dt><dd>${esc(R.patron)}</dd></div><div><dt>A Doctor ${esc(Th.company)}</dt><dd>${esc(R.doctor)}</dd></div></dl></div>`; }).join("")
        + `<div class="pane lit pad"><p style="margin:0">${esc(Th.note)}</p></div>` + icoFoot("Put the five together");
    }
    return h;
  }

  // What is said about one stored result: plain strings, ready for esc().
  function icoWords(r) {
    const sum = icono.lampSummary(r.lamps), names = (list, ids) => ids.map((id) => icoFind(list, id).name).join(", ");
    return { band: ICONO.dwelling.bands[r.band].name, awake: names(ICONO.gifts, sum.awake) || "none yet", dormant: names(ICONO.gifts, sum.dormant) || "none",
      charisms: names(ICONO.charisms, r.charisms), registers: names(ICONO.registers, r.registers) };
  }
  function IcoHome() {
    const rs = state.icono.results, r = rs[rs.length - 1], sitting = ui.ico.sitting === r.date;
    const S = icono.synthesis(r, sitting ? ui.ico.shadow.vice : ""), T = ICONO.synthesis, I = ICONO.intro;
    const part = (k, body) => `<div class="pane pad synth"><span class="rub">${esc(T.parts[k])}<span class="from"> · ${esc(T.says[k])}</span></span>${body}</div>`;
    const prev = rs.length > 1 ? rs[rs.length - 2] : null, A = prev ? icoWords(prev) : null, B = icoWords(r);
    const inRule = (title) => state.rule.some((x) => x.text === title);
    const cadWord = { day: "each day", week: "each week", month: "each month", year: "each year" };
    return `<p class="rub icoprog">The Icon Screen · ${esc(prettyISO(r.date))}</p><h1 class="h1">${esc(T.title)}</h1>
      <p class="lede">Five panels, one page. Provisional. Show it to a director, or to the friend who tells you the truth.</p>
      ${part("tone", `<h2 class="h2">${esc(S.tone.band)}</h2><p class="sub">${esc(S.tone.dwellings)}</p><p class="mt">${esc(S.tone.text)}</p>`)}
      ${part("ask", `<div class="pane-in">${lampsRow(S.ask ? icono.lampSummary(r.lamps).levels : {})}</div><h2 class="h2">Ask for ${esc(lower(S.ask.name))}</h2><p class="vtext sm">${esc(S.ask.petition)}</p>
        <p class="sub mt"><b>The prayer that feeds you now</b> (${esc(lower(S.ask.feedsName))} is your brightest lamp): ${esc(lower(S.ask.feeds))}</p>`)}
      ${part("mission", `<h2 class="h2">${esc(B.charisms)}</h2><p class="telos">${esc(S.mission.title)}, ${cadWord[S.mission.cadence]}.</p>
        <p class="note">A standing service for the field of ${fname(fieldById("mission"))}. Change the words until they are true of your life.</p>
        <div class="btnrow mt"><button class="pill gold" data-act="icoadd" data-k="mission" ${inRule(S.mission.title) ? "disabled" : ""}>${inRule(S.mission.title) ? "In my Rule" : "Add the mission item to my Rule"}</button></div>`)}
      ${part("ascetical", S.ascetical ? `<h2 class="h2">${esc(S.ascetical.virtue)}</h2><p class="sub">The tradition would look first at ${esc(lower(S.ascetical.name))}. The remedy is its opposite.</p><p class="telos">${esc(S.ascetical.title)}, ${cadWord[S.ascetical.cadence]}.</p>
        ${S.pairing ? `<p class="sub"><b>A likely pairing: ${esc(S.pairing.name)} and ${esc(lower(S.ascetical.name))}.</b> ${esc(S.pairing.text)}</p>` : ""}
        <p class="note">${S.ascetical.kept ? "Kept on this device, because you asked." : "Shown for this sitting only. It is not saved, and will be gone when you close the app."}</p>
        <div class="btnrow mt"><button class="pill gold" data-act="icoadd" data-k="practice" ${inRule(S.ascetical.title) ? "disabled" : ""}>${inRule(S.ascetical.title) ? "In my Rule" : "Add the practice to my Rule"}</button>${S.ascetical.kept ? `<button class="pill" data-act="icoforget">Forget this result</button>` : ""}</div>`
        : `<p class="sub">${esc(ICONO.shadow.notKept)} Nothing is missing that confession and direction cannot supply.</p>`)}
      ${part("register", `<h2 class="h2">${esc(B.registers)}</h2><dl class="facts"><div><dt>A patron</dt><dd>${esc(S.register.patron)}</dd></div><div><dt>A Doctor ${esc(ICONO.threshold.company)}</dt><dd>${esc(S.register.doctor)}</dd></div></dl>
        ${S.register.also ? `<p class="sub">Close beside it, ${esc(lower(S.register.also.name))}: ${esc(S.register.also.patron)}${S.register.also.doctor !== S.register.also.patron ? ", with " + esc(S.register.also.doctor) : ""}.</p>` : ""}
        <p class="note">This is a register of service. It does not tell you your state of life. No instrument can.</p>
        <div class="btnrow mt"><button class="pill gold" data-act="icosteward">Put patron and gifts on my steward card</button></div>`)}
      ${PREVIEW ? "" : `<div class="btnrow"><button class="gold-btn" data-act="icoprint">Print / save as PDF</button></div>`}
      <div class="lastwords"><p>${esc(I.last[0])}</p><p>${esc(I.last[1])}</p></div>
      ${prev ? `<h2 class="h2 mt">Then and now</h2><div class="pane pad"><table class="thennow"><caption class="vh">The earlier result beside the latest</caption>
        <thead><tr><td></td><th scope="col">${esc(prettyISO(prev.date))}</th><th scope="col">${esc(prettyISO(r.date))}</th></tr></thead><tbody>
        ${[["Dwelling", A.band, B.band], ["Lamps awake", A.awake, B.awake], ["Lamps dormant", A.dormant, B.dormant], ["Charisms", A.charisms, B.charisms], ["Register", A.registers, B.registers]].map(([k, a, b]) => `<tr><th scope="row">${k}</th><td>${esc(a)}</td><td class="${a === b ? "" : "chg"}">${esc(b)}</td></tr>`).join("")}</tbody></table>
        <p class="note mt">A change is not progress or decline. It is a different season. ${rs.length > 2 ? rs.length + " sittings are kept on this device." : ""}</p></div>` : ""}
      <div class="pane quiet pad"><span class="rub">Again, or not at all</span><p class="sub">Everything here stays on this device. It is part of your backup.</p>
        <div class="btnrow mt"><button class="pill" data-act="icoagain">Sit with it again</button><button class="pill" data-act="icodel1">Delete my Icon Screen results</button></div>
        ${ui.ico.del === "results" ? `<div class="confirm mt" role="group" aria-label="Delete my Icon Screen results"><p>Delete every Icon Screen result from this device? This cannot be undone.</p><div class="btnrow"><button class="gold-btn" data-act="icodel2">Yes, delete them</button><button class="pill" data-act="icokeepgoing">Keep them</button></div></div>` : ""}</div>`;
  }
  function Icono() {
    const dr = state.icono.draft;
    if (dr && ui.ico.view !== "intro") return IcoStep(dr);
    if (ui.ico.view === "intro" || !state.icono.results.length) return IcoIntro();
    return IcoHome();
  }
  // One printed page.
  function IconBook() {
    const r = icoLatest(); if (!r) return "";
    const S = icono.synthesis(r, ui.ico.sitting === r.date ? ui.ico.shadow.vice : ""), W = icoWords(r), I = ICONO.intro, T = ICONO.synthesis;
    return `<div class="bp bicon"><p class="bkick">THE ICON SCREEN · ${esc(prettyISO(r.date))}</p><h1>${esc(T.title)}</h1>
      <p><i>Provisional. A description of the material, to be shown to a director or to the friend who tells you the truth.</i></p>
      <div class="ba"><h3>${esc(T.parts.tone)}: ${esc(S.tone.band)} (${esc(S.tone.dwellings)})</h3><p>${esc(S.tone.text)}</p><p>${esc(S.tone.counsel)}</p></div>
      <div class="ba"><h3>${esc(T.parts.ask)}: ${esc(lower(S.ask.name))}</h3><p><i>${esc(S.ask.petition)}</i></p><p>Lamps awake: ${esc(W.awake)}. Dormant: ${esc(W.dormant)}. Dormant is not absent.</p><p>The prayer that feeds you now: ${esc(lower(S.ask.feeds))}</p></div>
      <div class="ba"><h3>${esc(T.parts.mission)}: ${esc(W.charisms)}</h3><p>${esc(S.mission.title)}.</p><p>${esc(ICONO.icon.test)}</p></div>
      ${S.ascetical ? `<div class="ba"><h3>${esc(T.parts.ascetical)}: ${esc(lower(S.ascetical.virtue))}</h3><p>The tradition would look first at ${esc(lower(S.ascetical.name))}. ${esc(S.ascetical.title)}.</p><p>Only a confessor can judge sin. Bring this one sentence to confession and to direction.</p></div>` : ""}
      <div class="ba"><h3>${esc(T.parts.register)}: ${esc(W.registers)}</h3><p>A patron: ${esc(S.register.patron)}. A Doctor ${esc(ICONO.threshold.company)}: ${esc(S.register.doctor)}.</p><p>${esc(ICONO.threshold.note)}</p></div>
      <p class="bend"><i>${esc(I.last[0])}</i></p></div>`;
  }

  function icoShow() {
    render({ nav: true }); window.scrollTo(0, 0);
    const h1 = root.querySelector("main h1"); if (h1) { h1.tabIndex = -1; try { h1.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } }
  }
  function icoTo(step) { const dr = state.icono.draft; if (!dr) return; dr.step = step; ui.ico.del = false; save(); icoShow(); }
  // What is still open on a panel: a message and the first place to look, or null when it is complete.
  function icoOpen(dr) {
    const count = (list) => list.filter((v) => v == null).length, first = (kind, list) => "#q-" + kind + "-" + list.findIndex((v) => v == null);
    const say = (n, one, many) => (n === 1 ? "One " + one + " is still open." : n + " " + many + " are still open.");
    if (dr.step === "p1" && count(dr.d)) return { msg: say(count(dr.d), "question", "questions"), sel: first("d", dr.d) };
    if (dr.step === "p2" && count(dr.l)) return { msg: say(count(dr.l), "statement", "statements"), sel: first("l", dr.l) };
    if (dr.step === "p3" && dr.s.length !== ICONO.icon.pick) return { msg: "Choose four scenes. You have chosen " + dr.s.length + ".", sel: ".scenes" };
    if (dr.step === "p4" && !icono.shadow(ui.ico.shadow.a)) return { msg: "Answer at least four, or skip this panel.", sel: "#q-x-0" };
    if (dr.step === "p5" && count(dr.t)) return { msg: say(count(dr.t), "question", "questions"), sel: first("t", dr.t) };
    return null;
  }
  function icoFinish() {
    const dr = state.icono.draft; if (!dr) return;
    const d = icono.dwelling(dr.d), l = icono.lamps(dr.l), c = icono.charisms(dr.s), t = icono.threshold(dr.t);
    if (!d || !l || !c || !t) { flash("One panel is not finished yet."); return icoTo(!d ? "p1" : !l ? "p2" : !c ? "p3" : "p5"); }
    const res = icono.clean({ date: todayISO(), band: d.band, lamps: l.levels, charisms: c.top, registers: t.top, vice: dr.vice });
    if (!res) return flash("That could not be put together. Nothing was changed.");
    if (!ui.ico.shadow.vice && dr.vice) ui.ico.shadow.vice = dr.vice;
    ui.ico.shadow.a = []; ui.ico.sitting = res.date; ui.ico.view = null; ui.ico.del = false;
    commitIcono({ results: state.icono.results.filter((x) => x.date !== res.date).concat(res), draft: null });
    icoShow();
  }
  // Results go the long way round: merged, normalised, saved.
  function commitIcono(next) { state = normalise(Object.assign({}, state, { icono: next })); save(); }

  function icoAnswer(el) {
    const kind = el.dataset.ico, i = Number(el.dataset.i), dr = state.icono.draft;
    if (kind === "x") { // the Shadow Panel: memory only, never saved
      if (i >= 0 && i < ICONO.shadow.scenarios.length) ui.ico.shadow.a[i] = icono.VICE_IDS.includes(el.value) ? el.value : null;
      return;
    }
    if (!dr) return;
    const n = Number(el.value);
    if (kind === "d" && dr.d[i] !== undefined && ICONO.dwelling.questions[i].a[n]) dr.d[i] = n;
    else if (kind === "l" && dr.l[i] !== undefined && n >= 0 && n <= 3) dr.l[i] = n;
    else if (kind === "t" && dr.t[i] !== undefined && icono.REGISTER_IDS.includes(el.value)) dr.t[i] = el.value;
    else if (kind === "s" && icono.SCENE_IDS.includes(el.value)) {
      if (el.checked) {
        if (dr.s.length >= ICONO.icon.pick) { el.checked = false; return flash("Four scenes only. Let one go to choose another."); }
        if (!dr.s.includes(el.value)) dr.s.push(el.value);
      } else dr.s = dr.s.filter((id) => id !== el.value);
      const c = document.getElementById("ico-count"); if (c) c.textContent = dr.s.length + " of " + ICONO.icon.pick + " chosen";
    } else if (kind === "keep") {
      if (el.checked) dr.vice = icoVice(dr); else { if (!ui.ico.shadow.vice) ui.ico.shadow.vice = dr.vice; dr.vice = ""; }
    } else return;
    save();
  }

  const icoActs = {
    icostart: () => { ui.ico.view = null; ui.ico.shadow = { a: [], vice: "", keep: false }; ui.ico.sitting = ""; ui.ico.del = false;
      commitIcono({ results: state.icono.results, draft: { step: "p1" } }); icoShow(); },
    icohome: () => { ui.ico.view = null; icoShow(); },
    icoagain: () => { ui.ico.view = "intro"; ui.ico.del = false; icoShow(); },
    iconext: () => { const dr = state.icono.draft; if (!dr) return;
      if (dr.step[0] === "p") { const open = icoOpen(dr);
        if (open) { flash(open.msg); const q = root.querySelector(open.sel); if (q) { q.scrollIntoView({ block: "center" }); const f = q.querySelector("input"); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } } } return; } }
      if (dr.step === "p4") { ui.ico.shadow.vice = icono.shadow(ui.ico.shadow.a).vice; if (dr.vice) dr.vice = ui.ico.shadow.vice; }
      if (dr.step === "r5") return icoFinish();
      icoTo(ICO_STEPS[ICO_STEPS.indexOf(dr.step) + 1]); },
    icoback: () => { const dr = state.icono.draft; if (!dr) return go("more");
      if (dr.step === "p1") return go("more");
      icoTo(dr.step === "p5" && !icoVice(dr) ? "p4" : ICO_STEPS[ICO_STEPS.indexOf(dr.step) - 1]); },
    icoskip: () => { const dr = state.icono.draft; if (!dr) return; ui.ico.shadow = { a: [], vice: "", keep: false }; dr.vice = ""; icoTo("p5"); flash("Skipped. Nothing is counted against you."); },
    icodiscard: () => { ui.ico.del = "draft"; render(); const y = root.querySelector('[data-act="icodiscard2"]'); if (y) { try { y.focus({ preventScroll: true }); } catch (e) { y.focus(); } y.scrollIntoView({ block: "nearest" }); } },
    icodiscard2: () => { ui.ico.shadow = { a: [], vice: "", keep: false }; ui.ico.del = false; ui.ico.view = null; commitIcono({ results: state.icono.results, draft: null }); icoShow(); flash("This sitting is discarded"); },
    icokeepgoing: () => { ui.ico.del = false; render(); },
    icoadd: (el) => { const r = icoLatest(); if (!r) return; const S = icono.synthesis(r, ui.ico.sitting === r.date ? ui.ico.shadow.vice : ""), item = el.dataset.k === "practice" ? S.ascetical : S.mission;
      if (!item) return; if (state.rule.some((x) => x.text === item.title)) return flash("Already in your Rule");
      addPractice({ title: item.title, field: item.field, cadence: item.cadence, note: "From the Icon Screen" }); render(); flash("Added to your Rule, under " + fieldById(item.field).name); },
    icosteward: () => { const r = icoLatest(); if (!r) return; const S = icono.synthesis(r), next = Object.assign({}, state.steward, { gifts: state.steward.gifts.slice() }); let changed = false;
      if (!next.patron.trim()) { next.patron = S.register.patron; changed = true; }
      r.charisms.map((id) => icoFind(ICONO.charisms, id).name).forEach((name) => { const free = next.gifts.findIndex((g) => !g.trim()); if (free >= 0 && !next.gifts.some((g) => g.trim().toLowerCase() === name.toLowerCase())) { next.gifts[free] = name; changed = true; } });
      if (!changed) return flash("Your steward card already has a patron and three gifts. It was left as it is.");
      commit({ steward: next }); flash("Placed on your steward card, in your Rule"); },
    icoforget: () => { ui.ico.shadow.vice = ""; commitIcono({ results: state.icono.results.map((x) => Object.assign({}, x, { vice: "" })), draft: state.icono.draft }); render(); flash("The Shadow result is forgotten"); },
    icodel1: () => { ui.ico.del = "results"; render(); const y = root.querySelector('[data-act="icodel2"]'); if (y) { try { y.focus({ preventScroll: true }); } catch (e) { y.focus(); } y.scrollIntoView({ block: "nearest" }); } },
    icodel2: () => { icoReset(); commitIcono({ results: [], draft: null }); icoShow(); flash("Your Icon Screen results are deleted"); }
  };

  /* ───────── the Guide, My day and the calendar screen (js/guide.js) ─────────
     They are drawn by that file, with the helpers of this one. What they save goes through IL.api. */
  const showScreen = () => { render({ nav: true }); window.scrollTo(0, 0); const h1 = root.querySelector("main h1"); if (h1) { h1.tabIndex = -1; try { h1.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } } };
  const G = GUIDE ? GUIDE.mount({
    esc, icon, badge, fname, rc, bead, outLink, crisisNote, fmt, pretty, longDate, fromISO, isISO, isTime, todayISO, fieldById, compById, companionOf, periodKey, litDay, normTitle, ruleWeekday,
    WEEKDAYS, CONFESSION, DEFAULT_FLOOR: blank().floor, PREVIEW, root, caps, canSave, saveFile, exportCalendar, exportCalendarByField, makeICSByField, calendarEvents, icsEvent, icsWrap, icsStamp,
    state: () => state, ui, save, render, show: showScreen, flash, go, icoLatest: () => icoLatest(),
    print: (kind) => { ui.printKind = kind; ui.printing = true; writeNow(); render(); setTimeout(() => window.print(), 60); }
  }) : null;

  /* ───────── events ───────── */
  const acts = {
    tab: (el) => go(el.dataset.t),
    sub: (el) => go("more", el.dataset.s),
    back: () => go("more"),
    later: (el) => { ui.later[el.dataset.k] = true; render(); },
    reload: () => { writeNow(); location.reload(); },
    toggleprayer: () => { ui.showPrayer = !ui.showPrayer; render(); },
    open: (el) => { const id = el.dataset.f; if (!fieldById(id)) return; ui.open = ui.open === id ? null : id; ui.confirmFocus = null; renderAnchored("#field-" + id); },
    gofield: (el) => { const id = el.dataset.f; if (!fieldById(id)) return; checkDay(); ui.tab = "fields"; ui.sub = null; ui.open = id; render({ nav: true }); pushRoute();
      const c = document.getElementById("field-" + id); if (c) { c.scrollIntoView({ block: "start" }); window.scrollBy(0, -70); const b = c.querySelector(".field-head"); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } } } },
    keep: (el) => { const r = state.rule.find((x) => x.id === el.dataset.id); if (!r) return; const k = periodKey(r.cadence); r.done = r.done === k ? null : k; el.setAttribute("aria-pressed", r.done === k ? "true" : "false"); save(); },
    floorkeep: (el) => { const i = Number(el.dataset.i); if (!(i >= 0 && i < 3)) return; state.floorDay.done[i] = !state.floorDay.done[i]; el.setAttribute("aria-pressed", state.floorDay.done[i] ? "true" : "false"); save(); },
    climb: (el) => { const f = fieldById(el.dataset.f); if (!f) return; const r = state.fields[f.id]; if (r.level >= 4) return; r.level += 1; ui.gild = f.id; save(); render(); flash(f.name + ": " + LEVELS[r.level]); setTimeout(() => { ui.gild = null; }, 1500); if (r.level === 1) giveSticker("field-" + f.id); if (r.level === 4) giveSticker("radiant"); },
    setlevel: (el) => { const r = state.fields[el.dataset.f], n = Number(el.dataset.l); if (!r || !(n >= 1 && n <= 4)) return; r.level = r.level === n ? n - 1 : n; save(); render(); },
    focus: (el) => { const f = fieldById(el.dataset.f); if (!f) return; if (state.focus && state.focus.field === f.id) return;
      if (state.focus && fieldById(state.focus.field)) { ui.confirmFocus = f.id; render(); const y = root.querySelector('[data-act="focusyes"]'); if (y) { try { y.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } y.scrollIntoView({ block: "nearest" }); } return; }
      setFocusField(f); },
    focusyes: (el) => { const f = fieldById(el.dataset.f); if (f) setFocusField(f); },
    focusno: () => { ui.confirmFocus = null; render(); },
    place: (el) => { const f = fieldById(el.dataset.f); if (!f) return; const text = (state.fields[f.id].spend || "").trim().slice(0, 300); if (!text) return flash("Write your Spend line first");
      const sel = document.getElementById("cad-" + f.id), cad = sel && CADENCES.includes(sel.value) ? sel.value : "weekly";
      addPractice({ title: text, cadence: cad, note: f.name, field: f.id }); flash("Placed in your Rule, " + cad); },
    addrule: () => { const val = (id) => { const n = document.getElementById(id); return n ? n.value : ""; };
      const text = val("new-text").trim().slice(0, 300); if (!text) return flash("Say what the practice is");
      let companion = val("new-comp"), link = "";
      if (companion === "custom") { link = safeURL(val("new-link")); if (!link) return flash("That link is not a web address. Begin it with https://"); }
      else if (!compById(companion)) companion = "";
      const cad = val("new-cad"), time = val("new-time"), field = val("new-field");
      addPractice({ title: text, cadence: cad, time, field, companion, link });
      render(); const t = document.getElementById("new-text"); if (t) t.value = ""; flash("Added to your Rule"); },
    editrule: (el) => { ui.editRule = ui.editRule === el.dataset.id ? null : el.dataset.id; renderAnchored(`[data-act="editrule"][data-id="${cssq(el.dataset.id)}"]`); },
    delrule: (el) => { state.rule = state.rule.filter((r) => r.id !== el.dataset.id); save(); render(); flash("Removed from your Rule"); },
    ics: () => { exportCalendar(); },
    castleclose: () => { closeCastle(); },
    castleopen: () => { openCastle(); },
    giftclose: () => { ui.stickerGift = null; render(); },
    icsfields: () => { exportCalendarByField(); },
    todayview: (el) => { state.prefs.todayView = el.dataset.v === "day" ? "day" : "list"; save(); render(); },
    print: () => { ui.printKind = "rule"; render(); setTimeout(() => window.print(), 60); },
    icoprint: () => { ui.printKind = "icon"; ui.printing = true; writeNow(); render(); setTimeout(() => window.print(), 60); },
    printdiary: (el) => { const sel = document.getElementById("print-range"); ui.printRange = sel && ["day", "week", "month", "all"].includes(sel.value) ? sel.value : "month"; ui.day = isISO(el.dataset.d) ? el.dataset.d : null; ui.printKind = "diary"; ui.printing = true; writeNow();
      // With photographs: read them, draw the pages, and wait until every picture is ready before the print window opens.
      ph.hold = true; render();
      const pics = Object.keys(ph.need).filter((id) => ph.need[id] === 2);
      if (!pics.length) { ph.hold = false; setTimeout(() => window.print(), 60); return; }
      flash("Getting the photographs ready");
      pEnsure(pics).then(() => { render();
        return Promise.all(Array.from(root.querySelectorAll(".book img")).map((im) => (im.decode ? im.decode().catch(() => {}) : new Promise((res) => { if (im.complete) res(); else im.onload = im.onerror = res; })))); })
        .then(() => { ph.hold = false; if (ui.printing && ui.printKind === "diary") window.print(); }, () => { ph.hold = false; }); },
    photoadd: () => { const f = document.getElementById("photo-file"); if (f && !ph.busy) { f.value = ""; f.click(); } },
    photoopen: (el) => { if (!pList(viewDay()).some((p) => p.id === el.dataset.id)) return; ph.open = el.dataset.id; ph.opener = focusKey(el); ph.confirm = false; render(); focusOn(document.getElementById("photoview")); },
    photoclose: () => photoClose(),
    photostep: (el) => { const l = pList(viewDay()), i = l.findIndex((p) => p.id === ph.open), n = i + (Number(el.dataset.n) === -1 ? -1 : 1); if (i < 0 || n < 0 || n >= l.length) return; ph.open = l[n].id; ph.confirm = false; photoShow(); },
    photomove: (el) => { const l = pList(viewDay()), i = l.findIndex((p) => p.id === ph.open), n = i + (Number(el.dataset.n) === -1 ? -1 : 1); if (i < 0 || n < 0 || n >= l.length) return;
      l.splice(n, 0, l.splice(i, 1)[0]); save(); photoShow(); flash("Now photograph " + (n + 1) + " of " + l.length); },
    photoremove: () => { ph.confirm = true; photoShow('[data-act="photoremove2"]'); },
    photokeep: () => { ph.confirm = false; photoShow('[data-act="photoremove"]'); },
    photoremove2: () => removePhoto(),
    daydel1: () => { ph.delDay = true; render(); const y = root.querySelector('[data-act="daydel2"]'); focusOn(y); if (y) y.scrollIntoView({ block: "nearest" }); },
    daykeep: () => { ph.delDay = false; render(); focusOn(root.querySelector('[data-act="daydel1"]')); },
    daydel2: () => { const d = viewDay(), ids = pList(d).map((p) => p.id); delete state.journal[d]; ph.delDay = false; ph.open = null; ph.msg = ""; dirty = true; writeNow();
      if (storageOK && PHOTOS && ids.length) PHOTOS.remove(ids).catch(() => {});
      render(); flash("This day's page is deleted"); const h1 = root.querySelector("main h1"); if (h1) { h1.tabIndex = -1; focusOn(h1); } },
    bkphotos1: () => { if (!PHOTOS || ph.ok !== true) return;
      PHOTOS.list().then((rows) => { const used = new Set(photoIds(state)), mine = rows.filter((r) => used.has(r.id));
        ph.bk = { n: mine.length, bytes: Math.round(mine.reduce((a, r) => a + r.bytes, 0) * 4 / 3) + JSON.stringify(state).length, busy: false };
        render(); focusOn(root.querySelector('[data-act="bkphotos2"]')); }, () => flash("The photographs could not be read.")); },
    bkphotosno: () => { ph.bk = null; render(); focusOn(root.querySelector('[data-act="bkphotos1"]')); },
    bkphotos2: () => { backupWithPhotos(); },
    restoreyes: () => { restoreWithPhotos(); },
    restoreno: () => { if (ph.restore && ph.restore.busy) return; ph.restore = null; render(); focusOn(document.getElementById("backup-in")); flash("Nothing was changed"); },
    diaryview: (el) => { checkDay(); ui.diaryView = el.dataset.v === "examen" ? "examen" : "diary"; render({ nav: true }); window.scrollTo(0, 0); pushRoute(); },
    dayshift: (el) => { const n = Number(el.dataset.n) || 0; ui.day = L.iso(L.shift(fromISO(viewDay()), n)); ph.msg = ""; ph.delDay = false; render(); },
    daytoday: () => { ui.day = null; ph.msg = ""; ph.delDay = false; render(); },
    opendiary: () => go("diary"),
    dayopen: (el) => { if (!isISO(el.dataset.d)) return; ui.day = el.dataset.d; ph.msg = ""; ph.delDay = false; render({ nav: true }); window.scrollTo(0, 0); },
    carry: (el) => { const d = el.dataset.d; if (!isISO(d)) return; const y = jGet(L.iso(L.shift(fromISO(d), -1))).p || {}; setPath("journal." + d + ".p", Object.assign({}, y)); save(); render(); flash("Carried forward"); },
    download: () => { const copy = JSON.parse(JSON.stringify(state)); copy.meta.lastBackup = new Date().toISOString();
      saveFile("illuminated-life-backup-" + todayISO() + ".json", JSON.stringify(copy, null, 2), "application/json").then((ok) => { if (ok) { markBackup(); flash("Backup saved"); } }); },
    copybackup: () => { state.meta.lastBackup = new Date().toISOString(); const text = JSON.stringify(state), out = document.getElementById("backup-out"); if (!out) return; out.hidden = false; out.value = text; out.focus(); out.select(); markBackup();
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => flash("Copied. Paste it somewhere safe."), () => flash("Select the text and copy it.")); },
    importpaste: () => { const n = document.getElementById("backup-in"); restore(n ? n.value : ""); },
    calview: (el) => { ui.calView = ["month", "week", "ahead"].includes(el.dataset.v) ? el.dataset.v : "month"; render(); },
    calshift: (el) => { const c = calMonth(), n = Number(el.dataset.n) === -1 ? -1 : 1, d = new Date(c.y, c.m + n, 1); if (d.getFullYear() < 1970 || d.getFullYear() > 2200) return; ui.cal = { y: d.getFullYear(), m: d.getMonth() }; ui.calFocus = null; render(); },
    weekshift: (el) => { const n = Number(el.dataset.n) === -7 ? -7 : 7; ui.calWeek = L.iso(L.shift(fromISO(ui.calWeek && isISO(ui.calWeek) ? ui.calWeek : todayISO()), n)); render(); },
    caltoday: () => { const n = new Date(); ui.cal = { y: n.getFullYear(), m: n.getMonth() }; ui.calWeek = null; ui.calFocus = todayISO(); render(); focusDay(ui.calFocus); },
    calday: (el) => { if (!isISO(el.dataset.d)) return; ui.calDay = el.dataset.d; ui.calFocus = el.dataset.d; ui.calOpener = focusKey(el); render(); const sh = document.getElementById("daysheet"); if (sh) { try { sh.focus({ preventScroll: true }); } catch (e) { sh.focus(); } } },
    calstep: (el) => { if (!ui.calDay) return; const d = L.shift(fromISO(ui.calDay), Number(el.dataset.n) === -1 ? -1 : 1); if (d.getFullYear() < 1970 || d.getFullYear() > 2200) return; ui.calDay = ui.calFocus = L.iso(d); ui.cal = { y: d.getFullYear(), m: d.getMonth() }; if (ui.calView === "week") ui.calWeek = ui.calDay; render(); },
    calclose: () => closeSheet(),
    // The Treasury
    tre: (el) => { ui.tre = ["overview", "ledger", "order", "goals", "theology"].includes(el.dataset.v) ? el.dataset.v : "overview"; ui.imp = null; render(); },
    tremonth: (el) => { ui.treMonth = shiftMonth(isMonth(ui.treMonth) ? ui.treMonth : monthOf(todayISO()), Number(el.dataset.n) === -1 ? -1 : 1); render(); },
    tregomonth: (el) => { if (isMonth(el.dataset.m)) { ui.treMonth = el.dataset.m; render(); } },
    treunplaced: (el) => { if (el.dataset.v === "ledger") { ui.tre = "ledger"; ui.treUnplaced = true; } else ui.treUnplaced = !ui.treUnplaced; render(); },
    txadd: () => {
      const val = (id) => { const n = document.getElementById(id); return n ? n.value : ""; };
      const d = val("tx-d"), t = val("tx-t").replace(/\s+/g, " ").trim().slice(0, 140), c = val("tx-c"), amt = Math.abs(MN.cents(val("tx-a")));
      if (!isISO(d)) { flash("Choose a date."); return; }
      if (!amt) { flash("Write the amount, for example 12,50."); return; }
      if (!IL.MONEY_PLACES.concat([""]).includes(c)) return;
      const x = { id: uid(), d, a: c === "in" ? amt : -amt, t: t || placeName(c), c, s: "hand" };
      const k = MN.key(x.t); if (k && c) state.treasury.rules[k] = c;
      ui.treMonth = monthOf(d); addTx([x]); ui.dropDrafts = true; render(); flash("Added to " + monthName(monthOf(d)) + ".");
    },
    txdel: (el) => { const T = state.treasury, n = T.tx.length; T.tx = T.tx.filter((x) => x.id !== el.dataset.id); if (T.tx.length < n) { save(); render(); flash("Line removed."); } },
    txguess: () => { let n = 0; state.treasury.tx.forEach((x) => { if (x.c === "") { const c = MN.guess(x.t, x.a, state.treasury.rules); if (c) { x.c = c; n++; } } }); save(); render(); flash(n ? n + (n === 1 ? " line placed. Check it." : " lines placed. Check them.") : "No good guess for these. Place them by hand, and the Treasury learns."); },
    impyes: () => { const I = ui.imp; if (!I || !I.fresh.length) { ui.imp = null; render(); return; } ui.imp = null; ui.treMonth = monthOf(I.to); ui.treUnplaced = false; addTx(I.fresh); render(); flash(I.fresh.length + (I.fresh.length === 1 ? " line brought in." : " lines brought in.")); },
    impno: () => { ui.imp = null; render(); },
    aifill: () => aiFill(),
    aisort: () => aiSort(),
    aistop: () => { if (ui.ai.ctl) ui.ai.ctl.abort(); },
    aiclear: () => { ui.ai.files = []; render(); },
    rulesclear: () => { state.treasury.rules = {}; save(); render(); flash("The learned patterns are forgotten. Your lines keep their places."); },
    goaladd: () => {
      const val = (id) => { const n = document.getElementById(id); return n ? n.value : ""; };
      const name = val("g-name").replace(/\s+/g, " ").trim().slice(0, 80), target = Math.abs(MN.cents(val("g-target"))), have = Math.min(target, Math.abs(MN.cents(val("g-have")))), by = val("g-by");
      if (!name) { flash("Give the goal a name."); return; }
      if (!target) { flash("Write the whole amount."); return; }
      state.treasury.goals.push({ id: uid(), name, kind: val("g-kind") === "debt" ? "debt" : "save", target, have, by: isISO(by) && by > todayISO() ? by : "", done: "" });
      save(); ui.dropDrafts = true; render(); flash("Goal added.");
    },
    goalpay: (el) => {
      const g = state.treasury.goals.find((x) => x.id === el.dataset.id); if (!g || g.done) return;
      const inp = document.getElementById("gp-" + g.id), c = Math.abs(MN.cents(inp ? inp.value : "")); if (!c) { flash("Write an amount."); return; }
      g.have = Math.min(g.target, g.have + c); ui.dropDrafts = true;
      if (g.have >= g.target) {
        g.done = todayISO();
        addHighlight({ d: g.done, t: (g.kind === "debt" ? "Free of " : "Reached: ") + g.name, f: "home", k: g.kind === "debt" ? "debt" : "goal", x: (g.kind === "debt" ? "Repaid in full: " : "Set aside in full: ") + mtext(g.target) + "." });
        save(); render(); flash(g.kind === "debt" ? "Repaid in full. It is on your timeline of graces." : "Reached. It is on your timeline of graces.");
      } else { save(); render(); flash(mtext(g.target - g.have) + " to go."); }
    },
    goaldel: (el) => { const G2 = state.treasury.goals, n = G2.length; state.treasury.goals = G2.filter((x) => x.id !== el.dataset.id); if (state.treasury.goals.length < n) { save(); render(); } },
    // The accountability buddy
    bfield: (el) => { const id = canonField(el.dataset.f); if (!id) return; const F2 = state.buddy.fields; state.buddy.fields = F2.includes(id) ? F2.filter((x) => x !== id) : F2.concat([id]); save(); render(); },
    blogopen: () => { ui.blog = !ui.blog; render(); if (ui.blog) { const n = document.getElementById("bl-n"); if (n) n.focus(); } },
    blog: () => {
      const dn = document.getElementById("bl-d"), nn = document.getElementById("bl-n"), d = dn && isISO(dn.value) && dn.value <= todayISO() ? dn.value : todayISO();
      state.buddy.log.push({ id: uid(), d, n: nn ? nn.value.slice(0, 2000) : "" }); state.buddy.log.sort((a, b) => a.d.localeCompare(b.d));
      ui.blog = false; ui.dropDrafts = true; save(); render(); flash("Kept. Next call: " + prettyISO(buddyNext()) + ".");
      if (!state.stickers.twobytwo) setTimeout(() => giveSticker("twobytwo"), 400);
    },
    bldel: (el) => { const n = state.buddy.log.length; state.buddy.log = state.buddy.log.filter((x) => x.id !== el.dataset.id); if (state.buddy.log.length < n) { save(); render(); } },
    bics: () => { const ev = buddyEvent(); if (!ev) return; saveFile("buddy-calls.ics", icsWrap("Buddy calls", icsEvent(ev, icsStamp())), "text/calendar;charset=utf-8").then((ok) => { if (ok) flash("Calendar file saved. Open it to add the calls."); }); },
    bend: () => { ui.bend = !ui.bend; render(); },
    bendyes: () => { Object.assign(state.buddy, { name: "", reach: "", agreed: "", next: "", fields: [], since: "" }); ui.bend = false; save(); render(); flash("The agreement is ended. Thank God for it."); },
    // The timeline of graces
    tlf: (el) => { ui.tlField = el.dataset.f === "all" || fieldById(el.dataset.f) ? canonField(el.dataset.f) || "all" : "all"; render(); },
    tlprompt: (el) => { ui.tlTitle = String(el.dataset.p || "").slice(0, 120); render(); const n = document.getElementById("hl-t"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } },
    hladd: () => {
      const val = (id) => { const n = document.getElementById(id); return n ? n.value : ""; };
      const d = val("hl-d"), t = val("hl-t").replace(/\s+/g, " ").trim();
      if (!t) { flash("Write what happened, in a line."); return; }
      if (!isISO(d) || d > todayISO()) { flash("Choose a date, today or before."); return; }
      if (addHighlight({ d, t, x: val("hl-x"), f: val("hl-f") })) { ui.tlTitle = ""; ui.tlDate = ""; ui.dropDrafts = true; render(); flash("Kept on the timeline."); }
    },
    hldel: (el) => { const n = state.highlights.length; state.highlights = state.highlights.filter((x) => x.id !== el.dataset.id); if (state.highlights.length < n) { save(); render(); } },
    ...(G ? G.acts : {}),
    gosteward: () => { go("rule"); const el = document.getElementById("steward"); if (el) { el.scrollIntoView({ block: "start" }); window.scrollBy(0, -70); } },
    ...icoActs,
    erase1: () => { const b = document.getElementById("erase2"); if (b) { b.hidden = false; b.focus(); } },
    erase2: () => { dirty = false; clearTimeout(saveTimer); unreadable = null; try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + "-unreadable");
        // The list of what was scanned goes too, and the page opens fresh so none of it lingers in memory.
        if (localStorage.getItem("il-scan-log") != null) { localStorage.removeItem("il-scan-log"); setTimeout(() => location.reload(), 900); } } catch (e) { /* nothing stored */ } state = blank(); stateRead = false; ui.mem = {}; ui.open = null; ui.day = null; icoReset();
      if (PHOTOS) PHOTOS.clear().catch(() => {}); // the photographs go with the words
      pForget(); go("today"); flash("Erased"); }
  };

  root.addEventListener("click", (e) => { const el = e.target.closest("[data-act]"); if (el && root.contains(el) && Object.prototype.hasOwnProperty.call(acts, el.dataset.act)) acts[el.dataset.act](el); });
  root.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.mem) { ui.mem[el.dataset.mem] = el.value; return; } // kept for this sitting only, never stored
    if (el.id === "tx-find") { ui.treFind = el.value.slice(0, 80); render(); return; }
    if (el.id === "hl-t") { ui.tlTitle = el.value.slice(0, 120); return; }
    if (el.id === "hl-d") { ui.tlDate = isISO(el.value) ? el.value : ""; return; }
    if (G && G.onInput(el)) return;
    if (el.id === "new-comp") { const l = document.getElementById("new-link"); if (l) l.hidden = el.value !== "custom"; return; }
    if (el.dataset.pcap) { const p = pList(viewDay()).find((x) => x.id === el.dataset.pcap); if (p) { p.caption = el.value.replace(/\s+/g, " ").slice(0, 120); save(); } return; }
    if (el.dataset.bind) {
      setPath(el.dataset.bind, el.value); save();
      if (el.dataset.bind.startsWith("treasury.")) refreshTreasury();
      if (el.dataset.bind === "buddy.name" && el.value.trim() && !state.buddy.since) state.buddy.since = todayISO();
      if (el.dataset.bind.startsWith("journal.")) { const h = document.getElementById("handoff"); if (h) h.hidden = !(viewDay() === todayISO() && isEvening() && jHas(jGet(todayISO()))); }
      if (el.dataset.rerender) render();
    }
  });
  root.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.toggle === "floorMode") { state.floorMode = !!el.checked; save(); render(); }
    if (el.dataset.toggle === "sundayFeasts") { state.prefs.sundayFeasts = !!el.checked; save(); render(); }
    if (el.id === "cal-region") { state.prefs.region = el.value === "nl" ? "nl" : "general"; save(); render(); flash("Calendar: " + L.REGIONS[state.prefs.region]); }
    if (el.id === "cal-jump" && isISO(el.value)) { const d = fromISO(el.value); ui.cal = { y: d.getFullYear(), m: d.getMonth() }; ui.calFocus = el.value; render(); focusDay(el.value); }
    if (el.dataset.ico) icoAnswer(el);
    if (el.dataset.txc) placeTx(el.dataset.txc, el.value);
    if (el.dataset.bsel === "rhythm") { state.buddy.rhythm = IL.BUDDY.rhythms.some((r) => r[0] === el.value) ? el.value : "fortnight"; save(); render(); }
    if (el.dataset.bsel === "weekday") { const w = Number(el.value); if (Number.isInteger(w) && w >= 0 && w <= 6) { state.buddy.weekday = w; save(); render(); } }
    if (el.dataset.bind === "buddy.name" || el.dataset.bind === "buddy.time") { state.buddy.name = state.buddy.name.trim().slice(0, 60); if (!isTime(state.buddy.time)) state.buddy.time = "19:00"; save(); render(); }
    if (el.id === "hl-f") ui.tlNewField = canonField(el.value);
    if (el.id === "ai-img" && el.files) {
      const im = caps.images || {}, max = Number(im.maxCount) || 1, big = Number(im.maxInputBytes) || 20000000;
      const picked = Array.from(el.files).filter((f) => f.size <= big); el.value = "";
      ui.ai.files = ui.ai.files.concat(picked).slice(0, max); if (picked.length < (el.files ? el.files.length : 0)) flash("A photograph was too large and was left out.");
      render();
    }
    if (el.id === "csv-file" && el.files && el.files[0]) {
      const file = el.files[0]; el.value = "";
      if (file.size > 8000000) { flash("That file is too large for a bank statement. Nothing was changed."); return; }
      const fr = new FileReader();
      fr.onload = () => { const res = MN.readCSV(String(fr.result)); if (res.error) { flash(res.error); return; } importRows(res); };
      fr.onerror = () => flash("That file could not be read. Nothing was changed."); fr.readAsText(file);
    }
    if (G) G.onChange(el);
    if (el.dataset.check) { setPath(el.dataset.check, !!el.checked); save(); }
    if (el.dataset.link) {
      const r = state.rule.find((x) => x.id === el.dataset.link); if (!r) return;
      const url = safeURL(el.value);
      if (el.value.trim() && !url) { flash("That link is not a web address. Begin it with https://"); return; }
      r.link = url; el.value = url; save();
    }
    if (el.dataset.range) ui.printRange = ["day", "week", "month", "all"].includes(el.value) ? el.value : "month";
    if (el.id === "photo-file" && el.files && el.files.length) { const files = Array.from(el.files); el.value = ""; addPhotos(files, viewDay()); }
    if (el.id === "backup-file" && el.files && el.files[0]) {
      // A backup of words alone is small. One with photographs can be large, but not without end.
      if (el.files[0].size > (ph.ok === true ? 600000000 : 5000000)) { flash("That file is too large to be a backup. Nothing was changed."); return; }
      const fr = new FileReader(); fr.onload = () => restore(String(fr.result)); fr.onerror = () => flash("That file could not be read. Nothing was changed."); fr.readAsText(el.files[0]);
    }
  });

  // Background and foreground: save on the way out, and notice a new day on the way back.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") writeNow();
    else if (checkDay()) render();
  });
  window.addEventListener("focus", () => { if (checkDay()) render(); });
  window.addEventListener("pageshow", () => { if (checkDay()) render(); });
  window.addEventListener("afterprint", () => { if (ui.printing) { ui.printing = false; ui.printKind = "rule"; ui.day = null; render(); } });
  if (G) root.addEventListener("keydown", (e) => G.onKey(e));
  window.addEventListener("popstate", () => { if (readHash()) { checkDay(); if (ui.tab === "diary") ui.day = null; render({ nav: true }); window.scrollTo(0, 0); } });
  // Another tab of the app saved: take its words and show them here.
  window.addEventListener("storage", (e) => {
    if (e.key !== null && e.key !== KEY) return;
    clearTimeout(saveTimer); dirty = false; loadFailed = false; unreadable = null;
    state = load(); render();
  });

  /* ───────── the doorway for other scripts (see the note at the top of this file) ───────── */
  IL.api = {
    getState: () => JSON.parse(JSON.stringify(state)),
    addPractice: (p) => { const r = addPractice(p); if (!r) return null; render(); return r.id; },
    setFloor: (lines) => { const a = Array.isArray(lines) ? lines : []; commit({ floor: [0, 1, 2].map((i) => (typeof a[i] === "string" ? a[i].trim() : state.floor[i])) }); return state.floor.slice(); },
    setSeasonField: (id) => { const f = fieldById(id); if (!f) return false; if (!(state.focus && state.focus.field === f.id)) setFocusField(f); return true; },
    setSteward: (patch) => { const p = patch && typeof patch === "object" && !Array.isArray(patch) ? patch : {}, next = Object.assign({}, state.steward);
      ["baptism", "patron", "stateOfLife", "call"].forEach((k) => { if (typeof p[k] === "string") next[k] = p[k]; });
      if (Array.isArray(p.gifts)) next.gifts = [0, 1, 2].map((i) => (typeof p.gifts[i] === "string" ? p.gifts[i] : state.steward.gifts[i]));
      commit({ steward: next }); return Object.assign({}, state.steward, { gifts: state.steward.gifts.slice() }); },
    iconoSummary: () => { const r = icoLatest(); return r ? icono.synthesis(r) : null; },
    makeICS: (opts) => makeICS(opts),
    makeICSByField: (opts) => makeICSByField(opts),
    makeDayICS: (isoDate) => (G ? G.makeDayICS(isoDate) : ""),
    removePractice: (id) => { const n = state.rule.length; state.rule = state.rule.filter((r) => r.id !== id); if (state.rule.length === n) return false; save(); render(); return true; },
    setChurch: (patch) => { const p = patch && typeof patch === "object" && !Array.isArray(patch) ? patch : {}, next = Object.assign({}, state.church);
      ["parish", "confession", "ahead", "beside", "behind"].forEach((k) => { if (typeof p[k] === "string") next[k] = p[k]; });
      if (!CONFESSION.includes(next.confession)) next.confession = state.church.confession;
      commit({ church: next }); return Object.assign({}, state.church); },
    setMovements: (id, m) => { const f = fieldById(id), p = m && typeof m === "object" && !Array.isArray(m) ? m : {}; if (!f) return false;
      const next = Object.assign({}, state.fields, { [f.id]: Object.assign({}, state.fields[f.id]) });
      [["receive", "receive"], ["bless", "bless"], ["spend", "spend"], ["return", "ret"]].forEach(([from, to]) => { if (typeof p[from] === "string") next[f.id][to] = p[from]; });
      commit({ fields: next }); return true; },
    setDay: (patch) => { const p = patch && typeof patch === "object" && !Array.isArray(patch) ? patch : {}, next = Object.assign({}, state.day);
      ["wake", "workStart", "workEnd", "bed"].forEach((k) => { if (isTime(p[k])) next[k] = p[k]; });
      if (typeof p.workVaries === "boolean") next.workVaries = p.workVaries;
      if (Number.isInteger(p.restDay) && p.restDay >= 0 && p.restDay <= 6) next.restDay = p.restDay;
      commit({ day: next }); return JSON.parse(JSON.stringify(state.day)); },
    setName: (name) => { commit({ prefs: Object.assign({}, state.prefs, { name: typeof name === "string" ? name : "" }) }); return state.prefs.name; },
    addCommitment: (c) => { const o = c && typeof c === "object" ? c : {}, id = uid(), before = state.day.fixed.length;
      commit({ day: Object.assign({}, state.day, { fixed: state.day.fixed.concat([{ id, title: o.title, start: o.start, end: o.end, date: o.date, weekday: o.weekday }]) }) });
      return state.day.fixed.length > before && state.day.fixed.some((x) => x.id === id) ? id : null; },
    removeCommitment: (id) => { const n = state.day.fixed.length; commit({ day: Object.assign({}, state.day, { fixed: state.day.fixed.filter((x) => x.id !== id) }) }); return state.day.fixed.length < n; },
    finishGuide: (made) => { commit({ guide: { done: todayISO(), draft: null, made: Array.isArray(made) ? made : state.guide.made } }); return state.guide.done; },
    batch: (fn) => { batching++; try { if (typeof fn === "function") fn(); } finally { batching--; if (!batching && drawLater) { drawLater = false; render(); } } },
    go: (route) => { const [t, sub] = String(route == null ? "" : route).replace(/^#/, "").split("/"); if (!SCREENS[t]) return false;
      go(t, t === "more" && SUBS[sub] ? sub : null); if (t === "diary" && sub === "examen") acts.diaryview({ dataset: { v: "examen" } }); return true; }
  };

  if (!readHash()) { ui.tab = "today"; }
  render({ nav: true });
  if (castleDue()) setTimeout(openCastle, 250); // the castle at the door, once a day
  pushRoute(true);
  if (loadFailed) flash("Your saved words could not be read. Nothing has been overwritten. Restore a backup from More.");
  // Can this browser window keep photographs? Once that is known, the Diary shows the card or the note, and stray pictures are cleared.
  if (PHOTOS) PHOTOS.ready().then((ok) => { ph.ok = !!ok; if (ok) sweepPhotos(); if (ui.tab === "diary" || (ui.tab === "more" && ui.sub === "backup")) render(); });

  /* sw:start */
  // Offline use, on the real site (and on localhost, for testing).
  const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (!PREVIEW && "serviceWorker" in navigator && (location.protocol === "https:" || local)) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !ui.updated) { ui.updated = true; render(); } });
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  /* sw:end */
})();
