/* Illuminated Life · the Treasury, the buddy and the timeline: words and pure helpers.
   Nothing here touches the screen or the saved state. js/app.js draws the screens.
   Scripture is quoted from the Douay-Rheims Bible (public domain); psalms carry both numberings.
   Catechism paragraphs are paraphrased, with their numbers, so each claim can be checked. */
(function () {
  "use strict";
  const IL = (window.IL = window.IL || {});

  /* ───────── the theology of money ─────────
     Each chapter: a title, one verse, the teaching in plain words, the Catechism, and one question to carry. */
  IL.MONEY_THEOLOGY = {
    lede: "Money is not a second world beside the spiritual life. It is one of the plainest places where love becomes visible, or does not.",
    chapters: [
      { id: "gift", move: "receive", title: "It was never mine first",
        verse: ["The earth is the Lord's and the fulness thereof: the world, and all they that dwell therein.", "Psalm 23:1 (24:1)"],
        text: "Everything you hold was given before it was earned: your life, your gifts, the health to work, the country you were born in. The goods of the earth were made for the whole human family. You may rightly own things, and the Church defends that right, but you hold them as a steward who will be asked about them. Ownership is real, and it is never absolute.",
        ccc: [["2402", "The goods of creation are meant for the whole human race."], ["2403", "The right to private property is real, but it does not cancel that first purpose."], ["2404", "What you own lawfully, you hold also for others, and it should profit them as well as you."]],
        ask: "Which thing that I own do I hold most tightly, as if it had never been given?" },
      { id: "steward", move: "bless", title: "The faithful steward",
        verse: ["Here now it is required among the dispensers, that a man be found faithful.", "1 Corinthians 4:2"],
        text: "The parables of money are parables of trust. The talents (Matthew 25:14-30) were given to be risked in love, not buried in fear. The steward of Luke 16 is praised not for his dishonesty but for his foresight. Faithfulness in small sums is the training ground for faithfulness in great things: the way you keep a budget is a small rehearsal of the way you keep a promise.",
        verse2: ["He that is faithful in that which is least, is faithful also in that which is greater.", "Luke 16:10"],
        ccc: [["2404", "The owner is a steward of Providence, to make the goods fruitful and share their benefits."], ["1806", "Prudence is right reason in action: it sees what is truly good here and chooses the right means."]],
        ask: "Where am I burying a talent out of fear?" },
      { id: "order", move: "bless", title: "A budget is the order of love",
        verse: ["For where thy treasure is, there is thy heart also.", "Matthew 6:21"],
        text: "St Augustine called virtue, briefly and truly, the order of love (City of God XV, 22). A budget is that order written down in numbers. It tells every euro where to go before the month tells it for you. The order matters: God first, then what is owed in justice, then prudence for tomorrow, then what life needs, then the tools of your calling, and then gladness. Not because gladness is least, but because it tastes better when nothing is stolen to pay for it.",
        ccc: [["2407", "Respect for goods asks for temperance, justice and solidarity together."], ["1809", "Temperance keeps the desire for created goods within the limits of what is honourable."]],
        ask: "If someone read my last month's spending, what would they say I love?" },
      { id: "firstfruits", move: "return", title: "First fruits, given first",
        verse: ["Honour the Lord with thy substance, and give him of the first of all thy fruits.", "Proverbs 3:9"],
        text: "Israel gave the first of the harvest before it knew how good the harvest would be. That is the point: giving first is an act of trust, giving last is an act of leftovers. The Church binds Catholics to help provide for her needs, each according to their means, but she sets no fixed percentage. The tithe of a tenth is a venerable measure from Scripture, not a law of the Church. Choose a proportion in advance, give it first, and give it gladly.",
        verse2: ["Every one as he hath determined in his heart, not with sadness, or of necessity: for God loveth a cheerful giver.", "2 Corinthians 9:7"],
        ccc: [["2043", "The fifth precept: help to provide for the needs of the Church, each according to their ability."], ["1351", "From the beginning, Christians brought gifts to the Eucharist for those in need."]],
        law: "Code of Canon Law, canon 222 §1: the faithful are obliged to assist with the needs of the Church.",
        ask: "Is my giving decided before the month begins, or after it ends?" },
      { id: "poor", move: "return", title: "The poor are not a charity, they are a claim",
        verse: ["Give alms out of thy substance, and turn not away thy face from any poor person: for so it shall come to pass that the face of the Lord shall not be turned from thee.", "Tobias 4:7"],
        text: "Love for the poor is not an extra for generous people. It belongs to the heart of the Gospel. The Fathers of the Church said it sharply: St John Chrysostom taught that not sharing our goods with the poor is to steal from them, and St Gregory the Great that when we give to the needy we give them what is theirs, paying a debt of justice more than doing a work of mercy. Give in secret where you can, and in person when you can: the coin and the face together.",
        verse2: ["It is a more blessed thing to give, rather than to receive.", "Acts 20:35"],
        ccc: [["2443", "God blesses those who come to the aid of the poor; Christ will recognise his chosen by what they did for them."], ["2445", "Love for the poor cannot coexist with an immoderate love of riches or their selfish use."], ["2446", "Chrysostom and Gregory the Great: giving to the poor is first a matter of justice."], ["2447", "The corporal and spiritual works of mercy, with almsgiving foremost among them."]],
        ask: "Whose face do I see when I give?" },
      { id: "justice", move: "spend", title: "What is owed, paid",
        verse: ["Owe no man any thing, but to love one another.", "Romans 13:8"],
        text: "Before generosity comes justice. Paying debts on time, paying fair prices and fair wages, paying taxes honestly, keeping contracts: these are not dull administration but the Seventh Commandment kept. Debt is not a sin in itself, but debt neglected, hidden or taken on carelessly wrongs another person. Zacchaeus shows the way back: restore what is owed, and then give.",
        verse2: ["Behold, Lord, the half of my goods I give to the poor; and if I have wronged any man of any thing, I restore him fourfold.", "Luke 19:8"],
        ccc: [["2409", "Keeping back what was lent, tax evasion, unjust wages, work poorly done and needless waste are forms of taking what is not ours."], ["2410", "Promises must be kept and contracts strictly observed."], ["2412", "Injustice requires reparation: what was taken must be restored."], ["2434", "A just wage is the legitimate fruit of work; to refuse or withhold it is a grave injustice."]],
        ask: "Is there a debt I am avoiding looking at?" },
      { id: "providence", move: "spend", title: "Prudence, not fear",
        verse: ["Be not therefore solicitous for to morrow; for the morrow will be solicitous for itself.", "Matthew 6:34"],
        text: "Jesus forbids anxiety, not planning. The same Lord praised the builder who first sits down and reckons the charges (Luke 14:28), and Joseph stored grain for the lean years (Genesis 41). A reserve, insurance and saving are prudence. Hoarding is not. The test is the heart: the rich fool of Luke 12 built bigger barns so that he would never need God again. Save as one who trusts; never save in order to stop trusting.",
        verse2: ["For which of you having a mind to build a tower, doth not first sit down, and reckon the charges that are necessary, whether he have wherewithal to finish it?", "Luke 14:28"],
        ccc: [["2830", "Give us this day our daily bread: a filial trust in the Father who gives us what life needs."], ["2834", "Pray and work: pray as if everything depended on God, and work as if everything depended on you."], ["2547", "The Lord grieves over the rich who find their consolation in abundance."]],
        ask: "Am I saving as one who trusts, or as one who is afraid?" },
      { id: "mammon", move: "bless", title: "Two masters",
        verse: ["You cannot serve God and mammon.", "Matthew 6:24"],
        text: "Money is a good servant and a terrible master. Avarice is one of the capital sins: it looks to possessions for the security that only God gives. Envy counts what others have. The Tenth Commandment reaches into desire itself, and asks for poverty of heart: not contempt for things, but a freedom from them that lets you hold them open-handed. Contentment is learned, the way St Paul learned it, in plenty and in want.",
        verse2: ["For the desire of money is the root of all evils.", "1 Timothy 6:10"],
        ccc: [["1866", "Avarice and envy are among the capital sins, which give rise to others."], ["2536", "The Tenth Commandment forbids greed and the unbridled desire for riches and their power."], ["2544", "Jesus asks his disciples to prefer him to everything; detachment from riches is needed to enter the Kingdom."], ["2546", "Blessed are the poor in spirit: poverty of heart, abandoned to the providence of the Father."]],
        ask: "What would I feel if I lost my savings tomorrow? That feeling is a teacher." },
      { id: "work", move: "receive", title: "Income is the fruit of work",
        verse: ["Behold the hire of the labourers, who have reaped down your fields, which by fraud has been kept back by you, crieth.", "James 5:4"],
        text: "Work is a share in God's own creating, and a wage is its fruit. Receive your income with thanks, as a gift that came through your own hands. Price your work justly, neither despising it nor inflating it. Where you employ or pay others, pay them fairly and promptly. A just price for your coaching, your photographs or your app is not greed: it is how a steward keeps the means to keep giving.",
        ccc: [["2427", "Human work proceeds from the person, made in God's image and called to continue creation."], ["2428", "In work the person exercises and fulfils part of the potential of their nature."], ["2434", "A just wage is the legitimate fruit of work."]],
        ask: "Do I receive my income with thanks, or only with relief?" },
      { id: "gladness", move: "spend", title: "Gladness has a place",
        verse: ["Go then, and eat thy bread with joy, and drink thy wine with gladness: because thy works please God.", "Ecclesiastes 9:7"],
        text: "Christ's first sign was more wine at a wedding. God gives richly, for our enjoyment as well as our use. A budget with no room for beauty, feasting and hospitality is not holy, only thin. Spend on gladness freely, inside its limits, and with others where you can: the feast is better shared. Keep Sunday free of buying and selling where you can; it keeps money in its place.",
        ccc: [["2185", "On Sundays, refrain from work and activities that hinder the worship owed to God and the joy of the Lord's Day."], ["1809", "Temperance is moderation, not refusal of good things."]],
        ask: "When did I last spend money purely for joy, and give thanks for it?" },
      { id: "widow", move: "return", title: "The widow's mite",
        verse: ["For all they did cast in of their abundance; but she of her want cast in all she had, even her whole living.", "Mark 12:44"],
        text: "God does not measure the size of the gift but the size of what is left behind. A small gift from a tight month may weigh more than a large one from plenty. So the proportion matters more than the sum, and the heart more than the proportion. No one is too poor to give something, and no one so rich that giving stops being a matter of trust.",
        ccc: [["2444", "The Church's love for the poor has always been part of her constant tradition."], ["2544", "The poor widow of Jerusalem gave from her poverty all she had to live on."]],
        ask: "What would it cost me to give as she gave?" },
      { id: "teaching", move: "bless", title: "The Church's social teaching, in short",
        text: "The Church has spoken about money and the economy for more than a century. Pope Leo XIII, in Rerum Novarum (1891), defended both the right to property and the rights of workers. St John Paul II, in Centesimus Annus (1991), praised the free economy within a framework of law and solidarity, and warned against idolatry of the market. Benedict XVI, in Caritas in Veritate (2009), asked for the logic of gift and gratuitousness inside economic life itself. Pope Francis, in Laudato Si' (2015), tied our spending to the care of our common home. Pope Leo XIV, in Dilexi Te (2025), returned to the love of the poor at the heart of the Christian life. Read one of them slowly in a season of the Household.",
        ccc: [["2419", "The Church makes a moral judgement on economic matters when the rights of the person or the salvation of souls require it."], ["2424", "A theory that makes profit the exclusive norm of economic activity is morally unacceptable."], ["2425", "The Church rejects both totalitarian collectivism and an unregulated individualism of the market."]],
        ask: "Which one of these will I read this year?" }
    ],
    // The four movements, applied to money.
    moves: [
      ["receive", "Receive", "Income comes in. Name it as gift and as fruit, and give thanks."],
      ["bless", "Bless", "Order it before the month does. Tell every euro where it goes."],
      ["spend", "Spend", "Pay what is owed, keep the reserve, meet the needs, feed the calling, keep a feast."],
      ["return", "Return", "Give the first fruits first, and find the poor by name."]
    ],
    // A short money examen for the monthly hour with the figures.
    examen: [
      "Thanks: what came in this month that I did not deserve?",
      "Order: did my spending follow the order I chose, or my moods?",
      "Justice: is anything owed that I have not paid or not faced?",
      "Return: did I give first, gladly, and to someone I can name?",
      "Fear: where did money make me anxious, envious or tight?",
      "Next: one thing to change next month. Only one."
    ],
    prayer: "Lord, all things are thine, and we have given thee what we received of thy hand (1 Chronicles 29:14). Teach me to receive with thanks, to order with wisdom, to spend with justice and gladness, and to give back first. Make me a faithful steward, and keep my heart free. Amen.",
    saints: [
      ["St Matthew", "The tax collector who left his counting table. Patron of accountants and bankers."],
      ["St Homobonus", "A merchant of Cremona who traded honestly and gave daily to the poor. Patron of business people."],
      ["St Elizabeth of Hungary", "A princess who spent her wealth on a hospital and her own hands on the sick."],
      ["Blessed Pier Giorgio Frassati", "A wealthy young man who gave away his bus fare and walked, so that the poor of Turin could eat."]
    ],
    note: "This is formation, not financial or tax advice. For decisions about debt, tax, savings or investments, ask a qualified adviser, and bring the questions about your heart to a priest."
  };

  /* ───────── the six parts, and where a line of the bank statement belongs ─────────
     Places: "in" for income, b0 to b5 for the six parts of the Treasury, "move" for money moved between your own accounts (not counted), "" for not yet placed. */
  IL.MONEY_PLACES = ["in", "b0", "b1", "b2", "b3", "b4", "b5", "move"];
  // Quiet first guesses for a Dutch bank statement. Your own choices always win, and are remembered.
  IL.MONEY_GUESS = [
    ["b0", /kerk|parochie|parish|caritas|missio|kerkbalans|collecte|donati|donation|gift aan|unicef|compassion|worldremit|rode kruis|red cross|artsen zonder|cordaid|kerk in nood|aid to the church|bisdom|diocese|stichting family of pure grace/i],
    ["b1", /belastingdienst|belasting|gemeente|waterschap|cjib|duo\b|aflossing|lening|loan|creditcard|incasso.*schuld|tax/i],
    ["b2", /spaar|savings|verzekering|insurance|pensioen|reserve/i],
    ["b3", /albert heijn|\bah\b|jumbo|lidl|aldi|dirk|plus supermarkt|ekoplaza|marqt|huur|rent\b|social hub|\bns\b|ns groep|gvb|ov-chipkaart|ovpay|eneco|vattenfall|essent|ziggo|kpn|vodafone|odido|t-mobile|apotheek|huisarts|tandarts|zilveren kruis|\bcz\b|vgz|menzis|ohra|etos|kruidvat|hema/i],
    ["b4", /open universiteit|\bou\.nl|udemy|coursera|boekhandel|bol\.com|lovable|github|anthropic|claude\.ai|openai|adobe|canva|notion|squarespace|wix|google workspace|apple\.com\/bill|iin\b|integrative nutrition|teemill|printful|kvk/i],
    ["b5", /restaurant|cafe|café|koffie|coffee|thuisbezorgd|uber ?eats|deliveroo|spotify|netflix|disney|pathe|pathé|cinema|bioscoop|museum|bloem|flower|concert|theater|ticket/i],
    ["in", /salaris|salary|loon\b|uwv|toeslag|teruggave|refund|honorarium|factuur.*betaald|invoice paid|stripe payout|paypal.*payout/i]
  ];
  IL.money = {};
  const M = IL.money;

  // Reads "1234.56", "1.234,56", "12,50", "-1,234.56" and "€ 12,50". Returns a number of euros (or 0).
  M.num = function (v) {
    let s = String(v == null ? "" : v).replace(/[^\d.,-]/g, "");
    const neg = s.startsWith("-") || /^\s*\(.*\)\s*$/.test(String(v)); s = s.replace(/-/g, "");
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
  };
  M.cents = (v) => Math.round(M.num(v) * 100);

  // The key a rule is learned by: the first two meaningful words of the description.
  M.key = function (desc) {
    const w = String(desc || "").toLowerCase().replace(/[0-9]+/g, " ").replace(/[^a-zà-ÿ ]+/g, " ").split(/\s+/).filter((x) => x.length > 1 && !["de", "het", "een", "van", "bv", "nv", "via", "the", "and", "pas", "betaalpas", "ideal", "sepa", "incasso", "overboeking", "betaling", "naam", "omschrijving", "bea", "gea", "pasvolgnr", "transactie", "term", "apple", "pay", "nr"].includes(x));
    return w.slice(0, 2).join(" ");
  };
  // Where a line probably belongs: your own remembered rule first, then the quiet guesses, then the sign.
  M.guess = function (desc, cents, rules) {
    const k = M.key(desc);
    if (k && rules && Object.prototype.hasOwnProperty.call(rules, k) && IL.MONEY_PLACES.includes(rules[k])) return rules[k];
    const d = String(desc || "");
    if (cents > 0) { if (/spaar|savings|eigen rekening|own account/i.test(d)) return "move"; return "in"; }
    for (const [place, re] of IL.MONEY_GUESS) if (place !== "in" && re.test(d)) return place;
    return "";
  };

  /* ───────── reading a bank's CSV file ─────────
     Works for the usual exports: ING, Rabobank, ABN AMRO (TXT), bunq, Revolut, ASN, Triodos, Knab, PocketSmith and most others.
     Returns { rows: [{ d, a, t }], skipped, format } or { error }. Nothing leaves the device. */
  function splitCSV(text, delim) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
  }
  function pickDelim(text) {
    const head = text.split(/\r?\n/).slice(0, 6).join("\n");
    const count = (d) => { let n = 0, q = false; for (const ch of head) { if (ch === '"') q = !q; else if (!q && ch === d) n++; } return n; };
    return [",", ";", "\t", "|"].sort((a, b) => count(b) - count(a))[0];
  }
  // Day-month or month-day: decided once for the whole file.
  function dateReader(samples) {
    let dmy = true;
    const parts = samples.map((s) => String(s).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)).filter(Boolean);
    if (parts.some((m) => Number(m[2]) > 12) && !parts.some((m) => Number(m[1]) > 12)) dmy = false;
    return function (v) {
      const s = String(v || "").trim(); let y, m, d, x;
      if ((x = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) { y = +x[1]; m = +x[2]; d = +x[3]; }
      else if ((x = s.match(/^(\d{4})(\d{2})(\d{2})$/))) { y = +x[1]; m = +x[2]; d = +x[3]; }
      else if ((x = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) { y = +x[3]; if (y < 100) y += 2000; if (dmy) { d = +x[1]; m = +x[2]; } else { m = +x[1]; d = +x[2]; } }
      else if ((x = s.match(/^(\d{1,2}) ([a-z]{3})[a-z]* (\d{4})/i))) { const mi = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(x[2].toLowerCase().replace("mei", "may").replace("mrt", "mar").replace("okt", "oct")); if (mi < 0) return ""; y = +x[3]; m = mi + 1; d = +x[1]; }
      else return "";
      const dt = new Date(y, m - 1, d);
      if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d || y < 1990 || y > 2200) return "";
      return y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    };
  }
  const find = (head, re, not) => head.findIndex((h, i) => re.test(h) && !(not && not.includes(i)));
  M.readCSV = function (text) {
    const src = String(text || "").replace(/^﻿/, "");
    if (!src.trim()) return { error: "The file is empty." };
    const delim = pickDelim(src), all = splitCSV(src, delim);
    if (all.length < 1) return { error: "No lines could be read." };
    const lower = (r) => r.map((c) => c.toLowerCase().replace(/[_"]/g, " ").replace(/\s+/g, " ").trim());
    let hi = all.slice(0, 12).findIndex((r) => lower(r).some((c) => /^(datum|date|transactiedatum|boekdatum|booking date|transaction date|completed date|started date|value date|rentedatum)$/.test(c) || /\bdate\b|datum/.test(c)));
    let rows, iDate, iAmt, iOut = -1, iIn = -1, iSign = -1, iDesc = [], format = "csv";
    if (hi >= 0) {
      const head = lower(all[hi]); rows = all.slice(hi + 1);
      iDate = find(head, /^(datum|date|transactiedatum|boekdatum|booking date|transaction date|completed date|started date)$/);
      if (iDate < 0) iDate = find(head, /date|datum/);
      iAmt = find(head, /^(bedrag|amount|bedrag \(eur\)|transactiebedrag|value|amount \(eur\)|bedrag eur)$/);
      if (iAmt < 0) iAmt = find(head, /bedrag|amount(?! *in)|value/, [iDate]);
      iOut = find(head, /^(af|debit|debet|uitgaven|withdrawal|withdrawals|money out|paid out|out)$/);
      iIn = find(head, /^(bij|credit|inkomsten|deposit|deposits|money in|paid in|in)$/);
      iSign = find(head, /^(af bij|af\/bij|debet\/credit|debit\/credit|credit\/debit|d\/c|type af bij)$/);
      if (iAmt >= 0 && (iAmt === iOut || iAmt === iIn)) iAmt = -1;
      ["^naam|^name$|^merchant|payee|^tegenpartij|^counterparty|naam tegenpartij|^description$|^omschrijving", "mededelingen|omschrijving|description|memo|details|reference|notitie|^note$"].forEach((p) => {
        const i = find(head, new RegExp(p), iDesc.concat([iDate, iAmt, iOut, iIn, iSign])); if (i >= 0) iDesc.push(i);
      });
      if (/merchant/.test(head.join(" ")) && /closing balance/.test(head.join(" "))) format = "PocketSmith";
      else if (head.includes("af bij")) format = "ING";
      else if (/naam tegenpartij/.test(head.join(" "))) format = "Rabobank";
    } else {
      // ABN AMRO's TXT export has no header: account, currency, date, balance before, balance after, value date, amount, description.
      rows = all; format = "ABN AMRO";
      const r0 = all[0] || [];
      if (r0.length >= 8 && /^\d{8}$/.test(r0[2]) && M.num(r0[6]) !== 0) { iDate = 2; iAmt = 6; iDesc = [7]; }
      else return { error: "This file has no header line that names a date and an amount. Export it again as CSV, with headers." };
    }
    if (iDate < 0 || (iAmt < 0 && iOut < 0 && iIn < 0)) return { error: "No date or amount column was found. Export the statement as CSV, with headers." };
    const readDate = dateReader(rows.slice(0, 60).map((r) => r[iDate]));
    let skipped = 0; const out = [];
    rows.forEach((r) => {
      const d = readDate(r[iDate]); if (!d) { skipped++; return; }
      let a = 0;
      if (iAmt >= 0) {
        a = M.cents(r[iAmt]);
        if (iSign >= 0) { const s = String(r[iSign] || "").trim().toLowerCase(); if (/^(af|d|debit|debet)/.test(s)) a = -Math.abs(a); else if (/^(bij|c|credit)/.test(s)) a = Math.abs(a); }
      } else {
        const o = iOut >= 0 ? Math.abs(M.cents(r[iOut])) : 0, n = iIn >= 0 ? Math.abs(M.cents(r[iIn])) : 0;
        a = n - o;
      }
      if (!a) { skipped++; return; }
      const t = iDesc.map((i) => r[i] || "").filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(" · ").replace(/\s+/g, " ").trim().slice(0, 140) || "No description";
      out.push({ d, a, t });
    });
    if (!out.length) return { error: "No lines with a date and an amount were found in this file." };
    return { rows: out, skipped, format };
  };
  // A fingerprint for the same line seen twice (a second import of the same month adds nothing).
  M.print = (x) => x.d + "|" + x.a + "|" + String(x.t || "").toLowerCase().replace(/\s+/g, " ").slice(0, 48);

  /* ───────── the accountability buddy ───────── */
  IL.BUDDY = {
    lede: "Two disciples, sent out two by two. One person who knows your Rule, and whom you call on an agreed rhythm.",
    why: "Iron sharpeneth iron, so a man sharpeneth the countenance of his friend.",
    whyRef: "Proverbs 27:17",
    rhythms: [["weekly", "Every week", 7], ["fortnight", "Every two weeks", 14], ["monthly", "Once a month", 30]],
    // Questions to bring to the call. Private: they stay here; you say what you choose.
    questions: [
      "Where did I see God at work since we last spoke?",
      "Which practice of my Rule did I keep, and which did I let go?",
      "My field for this season: what is the next small act?",
      "Money: did I give first, pay what is owed, and keep to my order? Where was I anxious or tight?",
      "Is there anything I am hiding, or hoping you will not ask about?",
      "What do I want you to ask me next time?",
      "How can I pray for you?"
    ],
    covenant: [
      "We keep the call even when there is little to say.",
      "We ask, we do not lecture. We listen, we do not fix.",
      "What is said stays between us, unless there is danger.",
      "We point each other to the sacraments, not to ourselves.",
      "Either of us may end the agreement, kindly, at any time."
    ],
    note: "A buddy is a friend in Christ, not a confessor, a director or a therapist. If something weighs heavily, take it to a priest or a professional."
  };

  /* ───────── the timeline of highlights ───────── */
  IL.TIMELINE = {
    lede: "Remember the ways the Lord has led you (Deuteronomy 8:2). A line of graces, kept so you can look back on the hard days and see the light.",
    prompts: ["A sacrament received", "A debt paid off", "A first gift given", "A conversation that changed something", "A prayer answered", "A step in my vocation", "A work finished", "A place where I saw light"]
  };
})();
