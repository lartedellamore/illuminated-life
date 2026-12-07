/* Rosary · Virtues · Vatican
   A small chapel book that opens over the app: the Holy Rosary (guided, with a bead counter
   and today's mysteries), the virtues and their vices explained with examples, a test, and
   links to the documents of the Holy See. Prayers are the traditional English texts.
   Self-contained: it reads nothing from the app and stores only the last tab and test score. */
(function () {
  var P = {
    sign: "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.",
    creed: "I believe in God, the Father almighty, Creator of heaven and earth; and in Jesus Christ, his only Son, our Lord, who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died and was buried. He descended into hell; on the third day he rose again from the dead; he ascended into heaven, and is seated at the right hand of God the Father almighty; from there he will come to judge the living and the dead. I believe in the Holy Spirit, the holy catholic Church, the communion of saints, the forgiveness of sins, the resurrection of the body, and life everlasting. Amen.",
    pater: "Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses, as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
    ave: "Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.",
    gloria: "Glory be to the Father, and to the Son, and to the Holy Spirit. As it was in the beginning, is now, and ever shall be, world without end. Amen.",
    fatima: "O my Jesus, forgive us our sins, save us from the fires of hell; lead all souls to heaven, especially those in most need of thy mercy.",
    salve: "Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us; and after this our exile, show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary. Pray for us, O holy Mother of God, that we may be made worthy of the promises of Christ.",
    oremus: "Let us pray. O God, whose only-begotten Son, by his life, death and resurrection, has purchased for us the rewards of eternal life: grant, we beseech thee, that meditating upon these mysteries of the most holy Rosary of the Blessed Virgin Mary, we may imitate what they contain and obtain what they promise. Through the same Christ our Lord. Amen."
  };

  var MYST = {
    joyful: { name: "The Joyful Mysteries", days: "Monday and Saturday", list: [
      ["The Annunciation", "Luke 1:26–38", "Humility"], ["The Visitation", "Luke 1:39–56", "Love of neighbour"],
      ["The Nativity", "Luke 2:1–20", "Poverty of spirit"], ["The Presentation in the Temple", "Luke 2:22–38", "Obedience"],
      ["The Finding in the Temple", "Luke 2:41–52", "Joy in finding Jesus"]] },
    luminous: { name: "The Luminous Mysteries", days: "Thursday", list: [
      ["The Baptism of the Lord", "Matthew 3:13–17", "Openness to the Holy Spirit"], ["The Wedding at Cana", "John 2:1–12", "To Jesus through Mary"],
      ["The Proclamation of the Kingdom", "Mark 1:14–15", "Conversion"], ["The Transfiguration", "Luke 9:28–36", "Desire for holiness"],
      ["The Institution of the Eucharist", "Luke 22:14–20", "Adoration"]] },
    sorrowful: { name: "The Sorrowful Mysteries", days: "Tuesday and Friday", list: [
      ["The Agony in the Garden", "Matthew 26:36–46", "Sorrow for sin"], ["The Scourging at the Pillar", "John 19:1", "Purity"],
      ["The Crowning with Thorns", "Matthew 27:27–31", "Moral courage"], ["The Carrying of the Cross", "Luke 23:26–32", "Patience"],
      ["The Crucifixion", "Luke 23:33–46", "Perseverance"]] },
    glorious: { name: "The Glorious Mysteries", days: "Wednesday and Sunday", list: [
      ["The Resurrection", "Mark 16:1–7", "Faith"], ["The Ascension", "Acts 1:6–11", "Hope"],
      ["The Descent of the Holy Spirit", "Acts 2:1–13", "Love of God"], ["The Assumption", "Revelation 12:1", "Grace of a happy death"],
      ["The Coronation of Mary", "Revelation 12:1", "Trust in Mary's intercession"]] }
  };
  var DAYSET = ["glorious", "joyful", "sorrowful", "glorious", "luminous", "sorrowful", "joyful"];

  /* Virtues and their vices. name, kind, what it is, too little, too much (or what opposes it), example, a practice, an examen question, source */
  var VIRT = [
    ["Faith", "Theological", "Grace lets the mind hold as true everything God has revealed, because God, who cannot deceive, has said it.", "Unbelief and deliberate doubt", "Credulity: believing every private revelation or rumour as if it were the faith", "A friend mocks the Real Presence at dinner. Faith does not argue to win; it says calmly what the Church believes and keeps loving the friend.", "Pray the Creed slowly each morning and read one article of the Catechism.", "Where do I let my feelings decide what is true?", "CCC 1814–1816"],
    ["Hope", "Theological", "Desiring heaven as our happiness and trusting God, not ourselves, to bring us there.", "Despair: \"God cannot forgive this\" or \"I will never change\"", "Presumption: expecting salvation without conversion", "After a week of failing your schedule, hope says: begin again today, his mercies are new every morning. Despair says: why bother.", "In every setback, say one act of hope: \"Jesus, I trust in you.\"", "Where have I quietly stopped expecting God to act?", "CCC 1817–1821"],
    ["Charity", "Theological", "Loving God above all for his own sake, and the neighbour as ourselves for love of God. It is the form of every virtue.", "Indifference, coldness, using people", "Charity has no excess, but a counterfeit does: people-pleasing that never tells the truth", "You are tired after a long day and your sister calls. Charity answers, and is honest that you can only talk for twenty minutes.", "One hidden act of love each day that no one will thank you for.", "Whom did I treat as an interruption today?", "CCC 1822–1829; 1 Cor 13"],
    ["Prudence", "Cardinal", "Right reason applied to action: seeing the real good here and now and choosing the right means to it.", "Rashness, thoughtlessness, never deciding", "Cunning and over-caution: endless planning that never acts", "Prudence picks one launch for this season instead of five, because it measures the plan against the real hours in the week.", "Before a decision: pray, ask one wise person, sleep on it, then act.", "Am I planning instead of doing, or doing without thinking?", "CCC 1806; ST II-II q.47"],
    ["Justice", "Cardinal", "The firm will to give God and neighbour what is their due.", "Taking, cutting corners, not paying what is owed", "Rigorism: justice without mercy", "Paying an invoice on time, giving a customer exactly what the shop page promised, keeping your word to the retreat team.", "Keep a short list of what you owe: replies, money, promises. Clear one item each day.", "Is there anything I owe to God or to someone that I am delaying?", "CCC 1807; ST II-II q.58"],
    ["Fortitude", "Cardinal", "Firmness in difficulty and constancy in doing good, even at a cost.", "Cowardice: avoiding the hard conversation or the exam", "Recklessness: courage without prudence, the extreme sport without the safety check", "Fortitude sits down at 06:15 to study when nothing in you wants to. It also says the honest thing to a friend kindly.", "Do the hardest task of the day first.", "What am I avoiding because it frightens me?", "CCC 1808; ST II-II q.123"],
    ["Temperance", "Cardinal", "Moderation in the desire for pleasure, so that the senses serve reason and love.", "Insensibility: refusing the good gifts of God, harshness toward the body", "Intemperance: excess in food, screens, work, praise", "Temperance closes the phone at 22:00, eats the soup with thanks, and does not use food or training as punishment.", "Choose one small pleasure to receive with gratitude and one to give up for love.", "What do I reach for when I am tired or lonely?", "CCC 1809; ST II-II q.141"],
    ["Humility", "Against pride", "Seeing ourselves as God sees us: every gift received, every sin our own. It is truth about the self.", "Pride: making oneself the measure, needing to be admired", "False humility: denying gifts God gave, so as not to use them", "Humility posts the artwork without needing the likes, and asks for help with the website without shame.", "Thank God by name for one gift each night, and admit one fault plainly.", "Where do I need to be seen, praised or right?", "CCC 2559, 1866; ST II-II q.161"],
    ["Liberality", "Against avarice", "A free hand with money and goods, using them well and giving gladly.", "Avarice: clinging, hoarding, money as security", "Prodigality: careless spending", "Setting aside the 10 percent first, before deciding what else the month allows.", "Give first, then budget the rest.", "Does money give me peace that only God should give?", "CCC 1866, 2536; ST II-II q.117"],
    ["Chastity", "Against lust", "The integration of sexuality within the whole person, so that love is self-gift and never use.", "Lust: treating the body, one's own or another's, as an object", "Prudishness: fear or contempt of the body", "Chastity guards the eyes and the imagination, and dresses and speaks in a way that honours both oneself and the other.", "Pray the Hail Mary at the first moment of temptation and change the place or screen.", "Do I see others as persons or as objects for my feelings?", "CCC 2337–2350"],
    ["Meekness", "Against wrath", "Mastery of anger so that it serves justice and never wounds.", "Wrath: outbursts, resentment, revenge", "Spinelessness: no anger even at real injustice", "When a team member forgets the retreat task again, meekness names it clearly and calmly, without sarcasm.", "Breathe out longer than in before answering when angry.", "Whom am I still punishing in my thoughts?", "CCC 1866, 2302–2304"],
    ["Abstinence and sobriety", "Against gluttony", "Ordered enjoyment of food and drink, received with thanks.", "Gluttony: eating or drinking past need, too fast, too much, too fussily", "Scrupulous restriction that harms health", "Grace before the meal, eating at a table, stopping when satisfied.", "Say grace at every meal, including lunch on the go.", "Do I use food to manage feelings?", "CCC 1866, 2290"],
    ["Kindness", "Against envy", "Rejoicing in the good of others as if it were our own.", "Envy: sadness at another's good, joy at their fall", "Flattery: praise that is not true", "A friend's shop launches before yours. Kindness shares her post and prays for her success.", "When you feel envy, pray for that person's good by name.", "Whose success makes me quiet or critical?", "CCC 2538–2540"],
    ["Diligence", "Against sloth", "Joyful zeal for the good, above all for God: doing the duty of the moment with love.", "Acedia: sadness at spiritual good, distraction, busyness that avoids the one thing needed", "Workaholism: activity that leaves no room for God or rest", "Acedia is not only lying in bed. It is also designing a fourth system instead of finishing the first launch.", "Do the next small thing in the season field, now, for ten minutes.", "Where is busyness hiding the one thing God is asking?", "CCC 1866, 2094, 2733"]
  ];

  var QUIZ = [
    ["Which virtue is called the form of all the virtues?", ["Faith", "Charity", "Prudence", "Justice"], 1, "Charity directs every virtue to God (CCC 1827)."],
    ["Which cardinal virtue is the 'charioteer' that guides the others?", ["Fortitude", "Temperance", "Prudence", "Justice"], 2, "Prudence applies right reason to action and guides the other virtues (CCC 1806)."],
    ["Expecting heaven without any conversion is a sin against which virtue?", ["Hope, by presumption", "Faith, by unbelief", "Charity, by envy", "Justice, by theft"], 0, "Presumption is the excess opposed to hope (CCC 2092)."],
    ["Acedia is best described as…", ["Physical tiredness", "Sadness at spiritual good", "Anger at injustice", "Love of money"], 1, "Acedia is a spiritual sloth that turns away from the joy of God (CCC 2094, 2733)."],
    ["Sadness at another person's good is…", ["Pride", "Envy", "Wrath", "Avarice"], 1, "Envy grieves at another's good (CCC 2539)."],
    ["Giving God and neighbour what is their due belongs to…", ["Justice", "Temperance", "Hope", "Meekness"], 0, "Justice is the firm will to give each their due (CCC 1807)."],
    ["Denying the gifts God gave you so you do not have to use them is…", ["True humility", "False humility", "Prudence", "Meekness"], 1, "Humility is truth: gifts are acknowledged as received and put to use."],
    ["Which virtue gives firmness in difficulty and constancy in doing good?", ["Fortitude", "Faith", "Liberality", "Kindness"], 0, "Fortitude (CCC 1808)."],
    ["Which mysteries are traditionally prayed on Thursday?", ["Joyful", "Sorrowful", "Glorious", "Luminous"], 3, "Saint John Paul II added the Luminous mysteries for Thursday (Rosarium Virginis Mariae, 2002)."],
    ["Using food or exercise as punishment is opposed to…", ["Temperance, which receives the body's goods with gratitude", "Justice", "Hope", "Liberality"], 0, "Temperance orders desire; it never makes the body an enemy."],
    ["The capital sin opposed by liberality is…", ["Lust", "Avarice", "Gluttony", "Pride"], 1, "Liberality uses goods freely and well; avarice clings to them."],
    ["Which is NOT one of the three theological virtues?", ["Faith", "Hope", "Prudence", "Charity"], 2, "Prudence is a cardinal virtue (CCC 1805, 1812)."]
  ];

  var LINKS = [
    ["All documents of the Holy See", "https://www.vatican.va/content/vatican/en.html", "The front door of vatican.va"],
    ["Magisterium of Pope Leo XIV", "https://www.vatican.va/content/leo-xiv/en.html", "Encyclicals, exhortations, homilies and messages"],
    ["The Supreme Pontiffs", "https://www.vatican.va/holy_father/index.htm", "Documents of earlier popes"],
    ["Catechism of the Catholic Church", "https://www.vatican.va/archive/ccc/index.htm", ""],
    ["The Bible", "https://www.vatican.va/archive/bible/index.htm", ""],
    ["Ecumenical Councils, including Vatican II", "https://www.vatican.va/archive/hist_councils/index.htm", ""],
    ["Code of Canon Law", "https://www.vatican.va/archive/cdc/index.htm", ""],
    ["Roman Curia", "https://www.vatican.va/content/romancuria/en.html", "Dicasteries and their documents"]
  ];

  var KEY = "il-chapel-book";
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
  function put(o) { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), o))); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var css = ".ilx-fab{position:fixed;right:16px;top:calc(14px + env(safe-area-inset-top));z-index:9990;border:1px solid #C9A961;background:#FBF8EF;color:#8A6D2F;border-radius:999px;padding:8px 14px;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 4px 16px rgba(120,140,170,.2);cursor:pointer}" +
    ".ilx-wrap{position:fixed;inset:0;z-index:9995;background:rgba(236,242,248,.75);backdrop-filter:blur(6px);display:flex;justify-content:center;overflow:auto}" +
    ".ilx{background:#FFFEFA;color:#3D4A5C;max-width:720px;width:100%;min-height:100%;padding:22px 20px 80px;font:400 16px/1.6 Inter,system-ui,sans-serif;box-shadow:0 0 40px rgba(120,140,170,.25)}" +
    ".ilx h2{font:500 30px/1.2 'Cormorant Garamond',Georgia,serif;margin:6px 0 4px;color:#2F3B4C}.ilx h3{font:600 20px/1.3 'Cormorant Garamond',Georgia,serif;margin:22px 0 6px;color:#2F3B4C}" +
    ".ilx .rub{font:600 11px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#A8873E}.ilx .sub{color:#5B6B80;font-size:14px}" +
    ".ilx .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 6px}.ilx .tab{border:1px solid #D7E2EE;background:#fff;color:#5B6B80;border-radius:999px;padding:7px 13px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}.ilx .tab.on{background:#C9A961;border-color:#C9A961;color:#fff}" +
    ".ilx .card{border:1px solid #E6EDF4;border-radius:14px;padding:14px 16px;margin:10px 0;background:#fff}.ilx .card.gold{border-color:#E8D9B0;background:#FDFAF1}" +
    ".ilx .prayer{font:400 19px/1.55 'Cormorant Garamond',Georgia,serif;color:#2F3B4C}.ilx details{border-top:1px solid #EEF2F6;padding:8px 0}.ilx summary{cursor:pointer;font-weight:600;color:#2F3B4C}" +
    ".ilx .beads{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.ilx .bead{width:22px;height:22px;border-radius:50%;border:1.5px solid #C9A961;background:#fff;cursor:pointer}.ilx .bead.done{background:#E9D8A6}.ilx .bead.big{width:28px;height:28px;background:#EAF3EC}" +
    ".ilx .btn{border:0;background:#C9A961;color:#fff;border-radius:999px;padding:9px 16px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}.ilx .btn.ghost{background:#fff;color:#5B6B80;border:1px solid #D7E2EE}" +
    ".ilx .close{position:sticky;top:0;float:right;margin:-6px -4px 0 0}.ilx dl{margin:6px 0}.ilx dt{font:600 12px Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#8EA0B5;margin-top:8px}.ilx dd{margin:2px 0 0}" +
    ".ilx .opt{display:block;width:100%;text-align:left;border:1px solid #D7E2EE;background:#fff;border-radius:12px;padding:10px 12px;margin:6px 0;font:500 15px Inter,system-ui,sans-serif;color:#3D4A5C;cursor:pointer}.ilx .opt.ok{background:#E8F4EA;border-color:#9CCBA5}.ilx .opt.no{background:#FBECEC;border-color:#E7B4B4}" +
    ".ilx a{color:#6C8DB5}";

  var ui = { tab: get().tab || "rosary", mys: DAYSET[new Date().getDay()], dec: 0, beads: 0, q: 0, score: 0, answered: null };

  function tabs() {
    return '<div class="tabs">' + [["rosary", "Holy Rosary"], ["virtues", "Virtues and vices"], ["test", "Test"], ["vatican", "Vatican documents"]].map(function (t) {
      return '<button class="tab' + (ui.tab === t[0] ? " on" : "") + '" data-x="tab" data-v="' + t[0] + '">' + t[1] + "</button>";
    }).join("") + "</div>";
  }

  function rosary() {
    var M = MYST[ui.mys], m = M.list[ui.dec];
    var h = '<p class="sub">Today, ' + esc(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()]) + ": " + esc(MYST[DAYSET[new Date().getDay()]].name) + ".</p>";
    h += '<div class="tabs">' + Object.keys(MYST).map(function (k) { return '<button class="tab' + (ui.mys === k ? " on" : "") + '" data-x="mys" data-v="' + k + '">' + esc(MYST[k].name.replace("The ", "").replace(" Mysteries", "")) + "</button>"; }).join("") + "</div>";
    h += '<div class="card gold"><span class="rub">' + esc(M.name) + " · " + esc(M.days) + '</span><h3>' + (ui.dec + 1) + ". " + esc(m[0]) + '</h3><p class="sub">' + esc(m[1]) + " · Fruit: " + esc(m[2]) + "</p>" +
      '<p class="sub">Our Father, ten Hail Marys, Glory Be, O my Jesus. Tap a bead for each prayer.</p><div class="beads">' +
      '<button class="bead big' + (ui.beads > 0 ? " done" : "") + '" data-x="bead" data-v="1" aria-label="Our Father"></button>';
    for (var i = 2; i <= 11; i++) h += '<button class="bead' + (ui.beads >= i ? " done" : "") + '" data-x="bead" data-v="' + i + '" aria-label="Hail Mary ' + (i - 1) + '"></button>';
    h += '</div><div class="tabs"><button class="btn ghost" data-x="prev">Previous mystery</button><button class="btn" data-x="next">' + (ui.dec < 4 ? "Next mystery" : "Close with the Hail Holy Queen") + "</button></div></div>";
    h += "<h3>How to pray it</h3><ol class=\"sub\"><li>On the crucifix: the Sign of the Cross and the Apostles' Creed.</li><li>First large bead: Our Father. Three small beads: three Hail Marys, for faith, hope and charity. Then Glory Be.</li><li>For each of the five mysteries: announce it, Our Father, ten Hail Marys, Glory Be, O my Jesus.</li><li>At the end: Hail, Holy Queen and the closing prayer.</li></ol>";
    h += "<h3>The prayers</h3>";
    [["The Sign of the Cross", P.sign], ["The Apostles' Creed", P.creed], ["Our Father", P.pater], ["Hail Mary", P.ave], ["Glory Be", P.gloria], ["O my Jesus (Fatima prayer)", P.fatima], ["Hail, Holy Queen", P.salve], ["Closing prayer", P.oremus]].forEach(function (p) {
      h += '<details><summary>' + esc(p[0]) + '</summary><p class="prayer">' + esc(p[1]) + "</p></details>";
    });
    return h;
  }

  function virtues() {
    var h = '<p class="sub">A virtue is a firm habit of doing good (CCC 1803). Most moral virtues stand in the middle between two vices: one of too little, one of too much. The theological virtues are given by God and have no excess, only counterfeits. The last seven stand against the seven capital sins.</p>';
    var kinds = ["Theological", "Cardinal"];
    VIRT.forEach(function (v, i) {
      if (i === 0) h += "<h3>The theological virtues</h3>";
      if (i === 3) h += "<h3>The cardinal virtues</h3>";
      if (i === 7) h += "<h3>The seven capital sins and their contrary virtues</h3>";
      h += '<details><summary>' + esc(v[0]) + (kinds.indexOf(v[1]) < 0 ? ' <span class="sub">· ' + esc(v[1]) + "</span>" : "") + '</summary><dl>' +
        "<dt>What it is</dt><dd>" + esc(v[2]) + "</dd><dt>Vice of too little</dt><dd>" + esc(v[3]) + "</dd><dt>Vice of too much, or its counterfeit</dt><dd>" + esc(v[4]) + "</dd>" +
        "<dt>An example</dt><dd>" + esc(v[5]) + "</dd><dt>A practice</dt><dd>" + esc(v[6]) + "</dd><dt>Examine yourself</dt><dd><i>" + esc(v[7]) + "</i></dd>" +
        '<dt>Source</dt><dd class="sub">' + esc(v[8]) + "</dd></dl></details>";
    });
    return h;
  }

  function test() {
    if (ui.q >= QUIZ.length) {
      var best = Math.max(get().best || 0, ui.score); put({ best: best });
      return '<div class="card gold"><span class="rub">Finished</span><h3>' + ui.score + " of " + QUIZ.length + '</h3><p class="sub">Your best: ' + best + ". Each question you missed is worth reading again under Virtues and vices.</p>" +
        '<button class="btn" data-x="restart">Take it again</button></div>' + selfTest();
    }
    var q = QUIZ[ui.q], h = '<p class="rub">Question ' + (ui.q + 1) + " of " + QUIZ.length + '</p><h3>' + esc(q[0]) + "</h3>";
    q[1].forEach(function (o, i) {
      var cls = ui.answered == null ? "" : i === q[2] ? " ok" : i === ui.answered ? " no" : "";
      h += '<button class="opt' + cls + '" data-x="ans" data-v="' + i + '"' + (ui.answered != null ? " disabled" : "") + ">" + esc(o) + "</button>";
    });
    if (ui.answered != null) h += '<p class="sub">' + (ui.answered === q[2] ? "Right. " : "Not quite. ") + esc(q[3]) + '</p><button class="btn" data-x="nextq">Next</button>';
    return h + selfTest();
  }

  function selfTest() {
    return '<h3>Self-examination</h3><p class="sub">Not a score: a mirror. Pray to the Holy Spirit first, answer honestly, and bring what is sin to confession.</p>' +
      VIRT.map(function (v) { return '<div class="card"><b>' + esc(v[0]) + '</b><br><span class="sub">' + esc(v[7]) + "</span></div>"; }).join("");
  }

  function vatican() {
    return '<p class="sub">The official documents of the Holy See, on vatican.va. They open in your browser.</p>' +
      LINKS.map(function (l) { return '<div class="card"><a href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + "</a>" + (l[2] ? '<br><span class="sub">' + esc(l[2]) + "</span>" : "") + "</div>"; }).join("");
  }

  var wrap = null;
  function draw() {
    if (!wrap) return;
    var body = ui.tab === "rosary" ? rosary() : ui.tab === "virtues" ? virtues() : ui.tab === "test" ? test() : vatican();
    wrap.innerHTML = '<div class="ilx" role="dialog" aria-label="Chapel book"><button class="btn ghost close" data-x="close">Close</button><span class="rub">The chapel book</span><h2>Rosary · Virtues · Vatican</h2>' + tabs() + body + "</div>";
  }
  function open() {
    wrap = document.createElement("div"); wrap.className = "ilx-wrap"; document.body.appendChild(wrap); draw();
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) return close();
      var b = e.target.closest("[data-x]"); if (!b) return;
      var x = b.getAttribute("data-x"), v = b.getAttribute("data-v");
      if (x === "close") return close();
      if (x === "tab") { ui.tab = v; put({ tab: v }); }
      if (x === "mys") { ui.mys = v; ui.dec = 0; ui.beads = 0; }
      if (x === "bead") { var n = +v; ui.beads = ui.beads >= n ? n - 1 : n; }
      if (x === "next") { if (ui.dec < 4) { ui.dec++; ui.beads = 0; } else { ui.tab = "rosary"; ui.dec = 0; ui.beads = 0; setTimeout(function () { var d = wrap.querySelectorAll("details"); if (d[6]) { d[6].open = true; d[7].open = true; d[6].scrollIntoView({ behavior: "smooth" }); } }, 50); } }
      if (x === "prev") { if (ui.dec > 0) { ui.dec--; ui.beads = 0; } }
      if (x === "ans" && ui.answered == null) { ui.answered = +v; if (+v === QUIZ[ui.q][2]) ui.score++; }
      if (x === "nextq") { ui.q++; ui.answered = null; }
      if (x === "restart") { ui.q = 0; ui.score = 0; ui.answered = null; }
      draw();
    });
  }
  function close() { if (wrap) { wrap.remove(); wrap = null; } }

  function init() {
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    window.IL = window.IL || {}; IL.tools = IL.tools || {}; IL.tools.chapelBook = { open: function () { if (!wrap) open(); } }; // opened from More, so no button floats over every screen
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
