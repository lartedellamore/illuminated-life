/* Scan · documents and the wallet, made into PDFs and filed in the right album.
   Documents: bills, letters and all the paperwork of the house. Wallet: receipts, warranties, tickets.
   Photos (or a PDF) go in, pages are straightened and cleaned, and one PDF comes out, named
   "YYYY-MM-DD Album - Title.pdf". In the installed desktop app it is written straight into
   ~/Desktop/Illuminated Life/01 Scans/<Documents|Wallet>/<Album>/. Elsewhere it is offered as a download.
   Pictures never leave this device, except when "Read it for me" is pressed: then the first page goes to Claude.
   The list of what was filed (no pictures) is kept on this device and with the page (db, desk/scans).
   Drawn in its own shadow root, inside the Scan tab (#scan). */
(function () {
  "use strict";
  var BASE = "~/Desktop/Illuminated Life/01 Scans";
  var PARTS = {
    doc: { name: "Documents", says: "Bills, letters, admin", albums: ["Bills", "Letters", "Bank & Tax", "Insurance & Health", "Home & Utilities", "Contracts & Subscriptions", "Work & Business", "Other"] },
    wallet: { name: "Wallet", says: "Receipts, warranties, tickets", albums: ["Receipts", "Warranties", "Tickets & Cards", "Other"] }
  };
  var KEY = "il-scan-log", MAX_SIDE = 2200;
  var S = { mode: "doc", album: "Bills", look: "clean", pages: [], pdf: null, title: "", date: iso(), amount: "", until: "", busy: "", note: "", last: null };
  var LOG = [], dbDoc = null, writing = false, dirty = false;
  var SR = null, desk = null, fsOK = false, dl = null, sample = null, installable = false;

  function iso(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag), k, v;
    if (attrs) for (k in attrs) { v = attrs[k]; if (v === false || v == null) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k === "value") e.value = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function safe(s) { return String(s || "").replace(/[\/\\:*?"<>|\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80); }
  function fileName() { var t = safe(S.title); return S.date + " " + S.album + (t ? " - " + t : "") + (S.amount ? " - EUR " + safe(S.amount) : "") + ".pdf"; }
  function folder() { return BASE + "/" + PARTS[S.mode].name + "/" + S.album; }

  /* ───────── the list of what was filed ───────── */
  try { LOG = JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { LOG = []; }
  function saveLog() {
    try { localStorage.setItem(KEY, JSON.stringify(LOG)); } catch (e) {}
    if (!dbDoc) return; if (writing) { dirty = true; return; } writing = true;
    Promise.resolve(dbDoc.set({ log: LOG })).catch(function () {}).then(function () { writing = false; if (dirty) { dirty = false; saveLog(); } });
  }
  function merge(other) {
    var seen = {}; LOG.forEach(function (x) { seen[x.id] = 1; });
    (other || []).forEach(function (x) { if (x && x.id && !seen[x.id]) LOG.push(x); });
    LOG.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); LOG = LOG.slice(0, 400);
  }

  /* ───────── pictures ───────── */
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { var k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("image")); };
      img.src = url;
    });
  }
  // Rotates and cleans one page. "clean": grey, paper made white and ink dark (a scanned look). "colour": gentle levels. "photo": as taken.
  function render(p, maxSide) {
    var src = p.src, r = ((p.rot % 360) + 360) % 360, side = r % 180 !== 0, w = side ? src.height : src.width, hh = side ? src.width : src.height;
    var k = Math.min(1, (maxSide || 99999) / Math.max(w, hh)), c = document.createElement("canvas"), x = c.getContext("2d");
    c.width = Math.round(w * k); c.height = Math.round(hh * k);
    x.translate(c.width / 2, c.height / 2); x.rotate(r * Math.PI / 180); x.scale(k, k); x.drawImage(src, -src.width / 2, -src.height / 2);
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (S.look === "photo") return c;
    var im = x.getImageData(0, 0, c.width, c.height), d = im.data, n = d.length / 4, hist = new Uint32Array(256), i, g;
    for (i = 0; i < d.length; i += 4) hist[(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0]++;
    function pct(q) { var s = 0, t = n * q; for (var j = 0; j < 256; j++) { s += hist[j]; if (s >= t) return j; } return 255; }
    var clean = S.look === "clean", lo = pct(clean ? 0.02 : 0.005), hi = pct(clean ? 0.6 : 0.995);
    if (hi - lo < 30) { lo = Math.max(0, hi - 30); }
    var span = 255 / Math.max(1, hi - lo);
    for (i = 0; i < d.length; i += 4) {
      if (clean) { g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 - lo) * span; g = g < 0 ? 0 : g > 255 ? 255 : g; g = 255 * Math.pow(g / 255, 1.35); d[i] = d[i + 1] = d[i + 2] = g; }
      else { for (var ch = 0; ch < 3; ch++) { g = (d[i + ch] - lo) * span; d[i + ch] = g < 0 ? 0 : g > 255 ? 255 : g; } }
    }
    x.putImageData(im, 0, 0); return c;
  }
  function thumb(p) { var c = render(p, 360); c.className = "pg"; c.setAttribute("role", "img"); c.setAttribute("aria-label", "Page preview"); return c; }
  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []); if (!files.length) return;
    var pdfs = files.filter(function (f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name); });
    if (pdfs.length) { S.pdf = pdfs[0]; S.pages = []; if (!S.title) S.title = safe(pdfs[0].name.replace(/\.pdf$/i, "")); S.note = "This PDF will be filed as it is. Choose its album below."; draw(); return; }
    S.pdf = null; S.busy = "load"; S.note = ""; draw();
    var bad = 0;
    files.reduce(function (pr, f) { return pr.then(function () { return loadImage(f).then(function (c) { S.pages.push({ id: uid(), src: c, rot: 0 }); }, function () { bad++; }); }); }, Promise.resolve())
      .then(function () { S.busy = ""; if (bad) S.note = bad + (bad === 1 ? " photo" : " photos") + " could not be read. iPhone HEIC photos: share or export them as JPEG first."; draw(); });
  }

  /* ───────── the PDF ───────── */
  function loadJsPdf() { return new Promise(function (res, rej) {
    if (window.jspdf && window.jspdf.jsPDF) return res();
    var s = document.createElement("script"); s.src = "js/jspdf.umd.min.js";
    s.onload = function () { window.jspdf && window.jspdf.jsPDF ? res() : rej(new Error("pdf")); }; s.onerror = function () { rej(new Error("pdf")); }; document.head.appendChild(s);
  }); }
  function buildPdf() {
    var J = window.jspdf.jsPDF, doc = null;
    S.pages.forEach(function (p) {
      var c = render(p, 2000), land = c.width > c.height, pw, ph;
      if (S.mode === "doc") { pw = land ? 297 : 210; ph = land ? 210 : 297; } else { pw = 100; ph = 100 * c.height / c.width; }
      if (!doc) doc = new J({ unit: "mm", format: [pw, ph], orientation: pw > ph ? "landscape" : "portrait", compress: true });
      else doc.addPage([pw, ph], pw > ph ? "landscape" : "portrait");
      var m = S.mode === "doc" ? 6 : 0, k = Math.min((pw - 2 * m) / c.width, (ph - 2 * m) / c.height), iw = c.width * k, ih = c.height * k;
      doc.addImage(c.toDataURL("image/jpeg", S.look === "clean" ? 0.78 : 0.85), "JPEG", (pw - iw) / 2, (ph - ih) / 2, iw, ih, undefined, "FAST");
    });
    doc.setProperties({ title: fileName().replace(/\.pdf$/, ""), subject: S.album, creator: "Illuminated Life" });
    return doc.output("blob");
  }
  function writeDesktop(blob, name) {
    var dir = folder(), path = dir + "/" + name;
    return desk.fs.mkdir(dir, { recursive: true }).then(function () { return blob.arrayBuffer(); }).then(function (buf) {
      var tries = 1;
      function free(p) { return desk.fs.exists(p).then(function (ex) { if (!ex) return p; tries++; return free(dir + "/" + name.replace(/\.pdf$/, " (" + tries + ").pdf")); }); }
      return free(path).then(function (p) { return desk.fs.writeFile(p, new Uint8Array(buf)).then(function () { return p; }); });
    });
  }
  function save() {
    if (S.busy) return;
    if (!S.pdf && !S.pages.length) { S.note = "Add a photo of the page first."; draw(); return; }
    var name = fileName(); S.busy = "save"; S.note = "Making the PDF…"; draw();
    var job = S.pdf ? Promise.resolve(S.pdf) : loadJsPdf().then(buildPdf);
    job.then(function (blob) {
      if (fsOK) return writeDesktop(blob, name).then(function (p) { return { where: "desk", path: p }; });
      if (dl) return dl.save({ filename: name, data: blob }).then(function () { return { where: "download" }; });
      // On an ordinary website there is no host to hand the file to: the browser saves it itself.
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      return { where: "download" };
    }).then(function (r) {
      var entry = { id: uid(), at: Date.now(), mode: S.mode, album: S.album, title: safe(S.title), date: S.date, amount: S.amount.trim().slice(0, 20), until: S.album === "Warranties" ? S.until : "", file: r.path ? r.path.split("/").pop() : name, path: r.path || "", pages: S.pdf ? 0 : S.pages.length };
      LOG.unshift(entry); merge([]); saveLog();
      S.last = entry; S.note = r.where === "desk" ? "Filed in " + PARTS[S.mode].name + " › " + S.album + "." : "Saved as " + name + ". Move it into " + PARTS[S.mode].name + " › " + S.album + " in your Scans folder.";
      S.pages = []; S.pdf = null; S.title = ""; S.amount = ""; S.until = ""; S.date = iso();
    }).catch(function (e) {
      var m = (e && (e.code || e.message)) || "";
      S.note = m === "declined" ? "You chose not to save the file." : m === "nosave" ? "Saving works in the installed desktop app, or inside Claude." : /^EPERM/.test(m) ? "The app was not allowed to write to your Desktop. Allow full access when it asks, then try again." : "The PDF could not be saved. Nothing was lost: your pages are still here.";
    }).then(function () { S.busy = ""; draw(); });
  }
  function reveal(path) { if (desk && desk.shell) desk.shell.showItemInFolder(path).catch(function () {}); }
  function openFolder() { if (!desk || !desk.shell) return; var p = folder(); desk.fs.mkdir(p, { recursive: true }).then(function () { return desk.shell.openPath(p); }).catch(function () { S.note = "The folder could not be opened."; draw(); }); }

  /* ───────── Read it for me: Claude reads the first page and fills in the details ───────── */
  function readIt() {
    if (!sample || !S.pages.length || S.busy) return;
    S.busy = "read"; S.note = "Reading the page…"; draw();
    render(S.pages[0], 1400).toBlob(function (blob) {
      var all = PARTS.doc.albums.map(function (a) { return "doc:" + a; }).concat(PARTS.wallet.albums.map(function (a) { return "wallet:" + a; }));
      var prompt = "This is a photo of a paper document or a receipt, to be filed. Reply with one JSON object only, no other text: " +
        '{"album": one of ' + JSON.stringify(all) + ', "title": the sender, shop or company and a two-to-four-word subject (max 60 characters, in the language of the document), "date": the document or purchase date as YYYY-MM-DD or "", "amount": the total amount due or paid as a plain number like 12.50, or "", "warranty_months": a number if a warranty period is printed, else 0}. ' +
        "A receipt for an appliance, electronics or furniture goes in wallet:Warranties. Never invent a value you cannot read.";
      Promise.resolve(sample.limits ? sample.limits() : null).then(function (l) {
        var o = { modelTier: "quick" }; if (!l || l.images) o.images = [blob];
        return sample(prompt, o);
      }).then(function (r) {
        var t = (r && r.text) || "", m = t.match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : null; if (!j) throw new Error("parse");
        var parts = String(j.album || "").split(":");
        if (PARTS[parts[0]] && PARTS[parts[0]].albums.indexOf(parts[1]) >= 0) { S.mode = parts[0]; S.album = parts[1]; }
        if (j.title) S.title = safe(j.title);
        if (/^\d{4}-\d{2}-\d{2}$/.test(j.date || "")) S.date = j.date;
        if (j.amount !== "" && j.amount != null && !isNaN(parseFloat(j.amount))) S.amount = parseFloat(j.amount).toFixed(2);
        var mo = parseInt(j.warranty_months, 10); if (mo > 0) { var d = new Date(S.date + "T12:00:00"); d.setMonth(d.getMonth() + mo); S.until = iso(d); }
        S.note = "Filled in. Check it, then save.";
      }).catch(function (e) { S.note = e && e.code === "rate_limited" ? "Too many requests just now. Fill it in yourself, or try again soon." : "The page could not be read. Fill in the details yourself."; })
        .then(function () { S.busy = ""; draw(); });
    }, "image/jpeg", 0.85);
  }

  /* ───────── drawing ───────── */
  function chips(items, cur, on) { return h("div", { class: "chips", role: "group" }, items.map(function (a) { return h("button", { type: "button", class: "chip", "aria-pressed": a[0] === cur ? "true" : "false", text: a[1], onclick: function () { on(a[0]); } }); })); }
  function field(label, input) { return h("label", { class: "f" }, [h("span", { text: label }), input]); }
  function draw() {
    if (!SR) return; var root = SR.getElementById("root"); if (!root) return;
    var keep = SR.activeElement && SR.activeElement.id; root.textContent = "";
    var P = PARTS[S.mode];
    // 1. what kind
    root.appendChild(h("div", { class: "modes" }, Object.keys(PARTS).map(function (k) {
      return h("button", { type: "button", class: "mode", "aria-pressed": S.mode === k ? "true" : "false", onclick: function () { if (S.mode !== k) { S.mode = k; S.album = PARTS[k].albums[0]; S.look = k === "doc" ? "clean" : "colour"; draw(); } } },
        [h("b", { text: PARTS[k].name }), h("span", { text: PARTS[k].says })]);
    })));
    // 2. the pages
    var pick = h("input", { type: "file", id: "pick", accept: "image/*,application/pdf", multiple: true, class: "hide", onchange: function () { addFiles(this.files); this.value = ""; } });
    var drop = h("label", { class: "drop", for: "pick" }, [h("b", { text: S.busy === "load" ? "Reading photos…" : S.pages.length || S.pdf ? "Add another page" : "Take or choose photos" }), h("span", { text: "One photo per page, from above, on a dark table. Or drop photos or a PDF here." })]);
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); addFiles(e.dataTransfer && e.dataTransfer.files); });
    var card = h("section", { class: "card" }, [pick, drop]);
    if (S.pdf) card.appendChild(h("div", { class: "row" }, [h("span", { class: "tx", text: "PDF: " + S.pdf.name }), h("button", { type: "button", class: "x", "aria-label": "Remove", text: "×", onclick: function () { S.pdf = null; draw(); } })]));
    if (S.pages.length) {
      card.appendChild(h("div", { class: "strip" }, S.pages.map(function (p, i) {
        return h("figure", { class: "page" }, [thumb(p), h("figcaption", {}, [
          h("span", { class: "n", text: String(i + 1) }),
          h("button", { type: "button", class: "x", title: "Turn", "aria-label": "Turn page " + (i + 1), text: "↻", onclick: function () { p.rot += 90; draw(); } }),
          i ? h("button", { type: "button", class: "x", title: "Earlier", "aria-label": "Move page " + (i + 1) + " earlier", text: "←", onclick: function () { S.pages.splice(i - 1, 0, S.pages.splice(i, 1)[0]); draw(); } }) : null,
          h("button", { type: "button", class: "x", title: "Remove", "aria-label": "Remove page " + (i + 1), text: "×", onclick: function () { S.pages.splice(i, 1); draw(); } })])]);
      })));
      card.appendChild(chips([["clean", "Clean scan"], ["colour", "Colour"], ["photo", "As taken"]], S.look, function (v) { S.look = v; draw(); }));
    }
    root.appendChild(card);
    // 3. where and what
    var d = h("section", { class: "card" }, [h("h3", { text: "Album" }), chips(P.albums.map(function (a) { return [a, a]; }), S.album, function (v) { S.album = v; draw(); })]);
    if (sample && S.pages.length) d.appendChild(h("button", { type: "button", class: "btn", disabled: !!S.busy, text: S.busy === "read" ? "Reading…" : "Read it for me", onclick: readIt }));
    var grid = h("div", { class: "grid" }, [
      field(S.mode === "doc" ? "From, and what about" : "Shop, and what", h("input", { id: "t", class: "box", value: S.title, placeholder: S.mode === "doc" ? "Vattenfall annual statement" : "Coolblue washing machine", oninput: function () { S.title = this.value; upd(); } })),
      field("Date", h("input", { id: "d", class: "box", type: "date", value: S.date, oninput: function () { if (this.value) S.date = this.value; upd(); } }))]);
    if (S.mode === "wallet" || S.album === "Bills") grid.appendChild(field("Amount €", h("input", { id: "a", class: "box", inputmode: "decimal", value: S.amount, placeholder: "0.00", oninput: function () { S.amount = this.value.replace(/[^\d.,]/g, ""); upd(); } })));
    if (S.album === "Warranties") grid.appendChild(field("Warranty until", h("input", { id: "u", class: "box", type: "date", value: S.until, oninput: function () { S.until = this.value; } })));
    d.appendChild(grid);
    var fn = h("p", { class: "path", id: "fn" }); d.appendChild(fn);
    d.appendChild(h("div", { class: "row wrap" }, [
      h("button", { type: "button", class: "btn solid", disabled: !!S.busy || (!S.pages.length && !S.pdf), text: S.busy === "save" ? "Saving…" : "Save PDF", onclick: save }),
      fsOK ? h("button", { type: "button", class: "btn", text: "Open this album", onclick: openFolder }) : null]));
    if (S.note) d.appendChild(h("p", { class: "note", role: "status", text: S.note }));
    if (S.last && S.last.path && fsOK) d.appendChild(h("button", { type: "button", class: "btn small", text: "Show " + S.last.file + " in Finder", onclick: function () { reveal(S.last.path); } }));
    if (!fsOK) d.appendChild(h("p", { class: "sub", text: desk && desk.install && installable ? "In the desktop app, scans go straight into Illuminated Life › 01 Scans on your Desktop. Here, they are downloaded." : (window.claude && window.claude.use ? "Scans are downloaded here. In the Illuminated Life desktop app they go straight into Illuminated Life › 01 Scans on your Desktop." : "Each scan is saved to this device as a PDF, through your browser's downloads. Nothing is uploaded.") }));
    if (!fsOK && installable) d.appendChild(h("button", { type: "button", class: "btn small", text: "Install the desktop app", onclick: function () { desk.install.request().catch(function () {}); } }));
    root.appendChild(d);
    function upd() { fn.textContent = (fsOK ? "Desktop › Illuminated Life › 01 Scans › " + P.name + " › " + S.album + " › " : "") + fileName(); }
    upd();
    // 4. warranties that are running out
    var today = iso(), soon = iso(new Date(Date.now() + 60 * 864e5));
    var war = LOG.filter(function (x) { return x.until; }).sort(function (a, b) { return a.until < b.until ? -1 : 1; });
    if (war.length) root.appendChild(h("section", { class: "card" }, [h("h3", { text: "Warranties" }), h("ul", {}, war.slice(0, 12).map(function (x) {
      var st = x.until < today ? "over" : x.until <= soon ? "soon" : "";
      return h("li", { class: "li " + st }, [h("span", { class: "tx", text: (x.title || x.file) + (x.amount ? " · €" + x.amount : "") }), h("span", { class: "when", text: (st === "over" ? "ended " : "until ") + x.until })]);
    }))]));
    // 5. recently filed
    if (LOG.length) root.appendChild(h("section", { class: "card" }, [h("h3", { text: "Recently filed" }), h("ul", {}, LOG.slice(0, 8).map(function (x) {
      return h("li", { class: "li" }, [h("span", { class: "tx", text: x.date + "  ·  " + x.album + (x.title ? "  ·  " + x.title : "") }),
        x.path && fsOK ? h("button", { type: "button", class: "x wide", text: "Show", "aria-label": "Show " + x.file + " in Finder", onclick: function () { reveal(x.path); } }) : null]);
    }))]));
    if (keep) { var el = SR.getElementById(keep); if (el && el.focus) try { el.focus({ preventScroll: true }); } catch (e) {} }
  }

  var CSS = ":host{display:block;color-scheme:light;--paper:#fff;--mist:#f2f8fb;--ink:#2e5561;--soft:#557a85;--line:#dcebf0;--gold:#b3925a;--gold-text:#8a6c3c;--cream:#f6ecc9;--sky:#cfe6f3;--rose:#f7dbe2;color:var(--ink);font:16px/1.45 Inter,'Avenir Next','Segoe UI',sans-serif}" +
    "*{box-sizing:border-box;min-width:0}#root{background:var(--mist);border-radius:22px;padding:12px;display:flex;flex-direction:column;gap:14px}" +
    ".card{background:var(--paper);border:1px solid var(--line);border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:12px}" +
    "h3{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold-text);font-weight:600;margin:0}p{margin:0}" +
    "button,input{font:inherit;color:var(--ink)}button{cursor:pointer}button:disabled{opacity:.55;cursor:default}" +
    "button:focus-visible,input:focus-visible,.drop:focus-within{outline:2px solid var(--gold);outline-offset:2px}" +
    ".modes{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mode{display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--line);background:var(--paper);border-radius:18px;padding:14px;min-height:72px}" +
    ".mode b{font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:600;line-height:1.1}.mode span{font-size:13px;color:var(--soft)}.mode[aria-pressed=true]{border-color:var(--gold);background:var(--cream)}" +
    ".hide{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}" +
    ".drop{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;border:1.5px dashed var(--gold);border-radius:18px;padding:26px 16px;background:linear-gradient(135deg,#d5ead9,var(--sky));cursor:pointer}" +
    ".drop b{font-family:'Cormorant Garamond',Georgia,serif;font-size:24px;font-weight:600}.drop span{font-size:13px;color:var(--soft)}.drop.over{background:var(--cream)}" +
    ".strip{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory}.page{flex:none;margin:0;scroll-snap-align:start;display:flex;flex-direction:column;gap:4px;width:140px}" +
    ".pg{width:140px;height:180px;object-fit:contain;background:#e9eef1;border-radius:10px;border:1px solid var(--line)}figcaption{display:flex;align-items:center}.n{font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;color:var(--gold-text);width:22px}" +
    ".chips{display:flex;flex-wrap:wrap;gap:6px}.chip{border:1px solid var(--line);background:var(--paper);border-radius:999px;padding:6px 14px;min-height:40px;font-size:14px;font-weight:500}.chip[aria-pressed=true]{border-color:var(--gold);background:var(--cream)}" +
    ".grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--soft);font-weight:500}" +
    ".box{width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--paper);min-height:44px;font-size:16px}" +
    ".path{font-size:13px;color:var(--soft);overflow-wrap:anywhere}.note{background:var(--cream);border-radius:14px;padding:10px 12px;font-size:14px}.sub{color:var(--soft);font-size:14px}" +
    ".row{display:flex;align-items:center;gap:10px}.row.wrap{flex-wrap:wrap}.tx{flex:1;overflow-wrap:anywhere}" +
    ".btn{flex:none;border:1px solid var(--gold);background:var(--paper);border-radius:999px;padding:8px 18px;font-size:14px;font-weight:500;min-height:44px;align-self:flex-start}.btn.solid{background:var(--ink);color:#fff;border-color:var(--ink);font-weight:600}.btn.small{min-height:40px;font-size:13px}" +
    ".x{flex:none;border:0;background:transparent;color:var(--soft);font-size:18px;min-width:40px;min-height:40px;border-radius:10px}.x.wide{font-size:13px;font-weight:600}.x:hover{background:var(--mist)}" +
    "ul{list-style:none;margin:0;padding:0}.li{display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid var(--line);font-size:14px}.li:last-child{border-bottom:0}" +
    ".when{font-size:13px;color:var(--soft);white-space:nowrap}.li.soon .when{color:var(--gold-text);font-weight:600}.li.over .when{color:#a5566c}" +
    "@media(max-width:420px){.modes{grid-template-columns:1fr}}";

  function mount() {
    var host = document.getElementById("scan"); if (!host || host.shadowRoot) return;
    SR = host.attachShadow({ mode: "open" });
    var st = document.createElement("style"); st.textContent = CSS; SR.appendChild(st);
    SR.appendChild(h("div", { id: "root" })); draw();
  }
  var appRoot = document.getElementById("app");
  if (appRoot && window.MutationObserver) new MutationObserver(mount).observe(appRoot, { childList: true, subtree: true });
  mount();

  if (window.claude && typeof window.claude.use === "function") {
    var use = function (name, ok) { try { Promise.resolve(window.claude.use(name)).then(function (c) { if (c) ok(c); }, function () {}); } catch (e) {} };
    use("downloads", function (c) { dl = c; });
    use("sample", function (c) { sample = c; draw(); });
    use("desktop", function (d) {
      desk = d;
      if (d.fs) { fsOK = true; draw(); return; }
      if (d.install) Promise.resolve(d.install.state()).then(function (s) { installable = s === "available"; draw(); }, function () {});
    });
    use("db", function (db) {
      try { var doc = db.doc("desk/scans"); } catch (e) { return; }
      Promise.resolve(doc.get()).then(function (snap) {
        var v = snap && (typeof snap.data === "function" ? snap.data() : snap.data !== undefined ? snap.data : snap);
        if (v && Array.isArray(v.log)) merge(v.log);
        dbDoc = doc; saveLog(); draw();
      }).catch(function () {});
    });
  }
  window.IL = window.IL || {}; IL.scan = { log: function () { return LOG.slice(); } };
})();
