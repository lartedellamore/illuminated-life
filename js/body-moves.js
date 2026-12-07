/* Body moves · original line-figure animations and mental models for every exercise in the Body studio.
   Each movement is two poses of a fine-line figure, eased back and forth with SVG animation,
   plus one image to hold in the mind and two cues. Drawn in gold on soft green, no photographs. */
(function () {
  "use strict";
  var STAND = { s: [110, 46], e: [112, 68], w: [112, 90], p: [108, 92], k: [110, 121], f: [110, 150] };
  var FRONT = { s: [96, 46], s2: [124, 46], e: [90, 66], w: [94, 86], e2: [130, 66], w2: [126, 86], p: [102, 90], p2: [118, 90], k: [100, 120], k2: [120, 120], f: [98, 150], f2: [122, 150] };
  function P(base, o) { var r = {}, k; for (k in base) r[k] = base[k].slice(); for (k in o) r[k] = o[k]; return r; }
  function up(pose, dy, except) { var r = {}; for (var k in pose) r[k] = (except && except.indexOf(k) >= 0) ? pose[k].slice() : [pose[k][0], pose[k][1] - dy]; return r; }

  var M = {
    squat: { a: P(STAND, { e: [118, 60], w: [124, 56] }), b: { s: [120, 78], e: [128, 90], w: [134, 82], p: [90, 114], k: [126, 116], f: [110, 150] },
      img: "Sit down between your heels onto a low stool that isn't there.", cues: ["Knees travel the same way as your toes", "Chest proud, weight through the whole foot"] },
    chairsquat: { a: P(STAND, { e: [122, 66], w: [134, 66] }), b: { s: [114, 60], e: [126, 66], w: [138, 66], p: [96, 104], k: [120, 118], f: [110, 150] },
      img: "A small pulse in a deep seat, like a lift bobbing between two floors.", cues: ["Stay low; move only a few centimetres", "Heels heavy, tailbone long"] },
    hinge: { a: P(STAND, {}), b: { s: [146, 80], e: [146, 100], w: [146, 120], p: [100, 94], k: [114, 122], f: [110, 150] },
      img: "Close a car door behind you with your hips.", cues: ["Soft knees, long flat back", "The weight slides down the front of the legs"] },
    pushup: { a: { s: [150, 112], e: [152, 130], w: [152, 148], p: [100, 124], k: [70, 136], f: [40, 146] }, b: { s: [150, 134], e: [136, 138], w: [152, 148], p: [100, 138], k: [70, 142], f: [40, 147] },
      img: "Your body is one plank of wood; push the floor away from you.", cues: ["Elbows angle back, not straight out", "Ribs down, seat tight"] },
    row: { a: { s: [146, 94], e: [146, 114], w: [146, 132], p: [96, 96], k: [104, 122], f: [100, 150] }, b: { s: [146, 94], e: [126, 86], w: [140, 102], p: [96, 96], k: [104, 122], f: [100, 150] },
      img: "Pull your elbow toward your back pocket.", cues: ["Shoulder blade slides back first", "Torso stays still and long"] },
    pallof: { a: P(STAND, { e: [120, 64], w: [118, 58] }), b: P(STAND, { e: [132, 60], w: [150, 60] }),
      img: "A strong door in the wind: pressed, it does not turn.", cues: ["Hips and shoulders stay square", "Breathe out as you press"] },
    calf: { a: P(STAND, {}), b: up(STAND, 8),
      img: "Rise like a ballerina onto the ball of the foot, through the big toe.", cues: ["Up quick, down slow", "Ankles do not roll outward"] },
    split: { a: { s: [108, 50], e: [108, 72], w: [108, 94], p: [106, 96], k: [128, 122], f: [132, 150], k2: [90, 124], f2: [72, 150] }, b: { s: [108, 66], e: [108, 88], w: [108, 110], p: [106, 112], k: [130, 116], f: [132, 150], k2: [94, 144], f2: [72, 150] },
      img: "Go down like an elevator, not forward like an escalator.", cues: ["Front knee over the middle of the foot", "Torso tall, back knee drops toward the floor"] },
    pistol: { a: P(STAND, { e: [122, 66], w: [136, 66] }), b: { s: [124, 82], e: [138, 84], w: [154, 84], p: [92, 116], k: [120, 118], f: [110, 150], k2: [130, 112], f2: [160, 108] },
      img: "Sit back on one leg while the other floats out like a drawbridge.", cues: ["Arms forward for balance", "Heel stays down, control the way down"] },
    hipthrust: { prop: "bench", a: { s: [62, 100], e: [72, 94], w: [82, 98], p: [104, 128], k: [138, 112], f: [150, 150] }, b: { s: [62, 100], e: [72, 94], w: [82, 98], p: [104, 102], k: [138, 104], f: [150, 150] },
      img: "Shine a torch from your belly button up to the ceiling.", cues: ["Chin tucked, ribs down", "Squeeze the seat at the top, no arching"] },
    press: { a: P(STAND, { e: [122, 60], w: [118, 46] }), b: P(STAND, { e: [114, 30], w: [112, 12] }),
      img: "Push the ceiling away from you.", cues: ["Ribs knit together, no leaning back", "Head goes through the window at the top"] },
    pull: { prop: "bar", a: { s: [110, 44], e: [117, 28], w: [118, 12], p: [110, 90], k: [112, 118], f: [110, 142] }, b: { s: [110, 26], e: [128, 30], w: [118, 12], p: [110, 72], k: [114, 100], f: [112, 124] },
      img: "Bend the bar and bring your chest up to meet it.", cues: ["Shoulders down and away from the ears first", "Lower slowly, all the way"] },
    scap: { prop: "bar", a: { s: [110, 44], e: [117, 28], w: [118, 12], p: [110, 90], k: [112, 118], f: [110, 142] }, b: { s: [110, 38], e: [117, 25], w: [118, 12], p: [110, 84], k: [112, 112], f: [110, 136] },
      img: "Arms straight; only the shoulder blades draw down, like closing a drawer.", cues: ["Elbows stay locked", "Small, clean movement"] },
    deadbug: { a: { s: [150, 142], e: [150, 124], w: [150, 106], p: [100, 142], k: [100, 116], f: [78, 116] }, b: { s: [150, 142], e: [170, 130], w: [190, 140], p: [100, 142], k: [76, 134], f: [48, 140], e2: [150, 124], w2: [150, 106], k2: [100, 116], f2: [78, 116] },
      img: "Your lower back is glued to the floor; only the limbs move.", cues: ["Opposite arm and leg reach long", "Breathe out as you reach"] },
    hollow: { a: { s: [146, 132], e: [166, 126], w: [186, 122], p: [104, 144], k: [76, 136], f: [50, 128] }, b: { s: [146, 124], e: [166, 118], w: [186, 114], p: [104, 144], k: [76, 140], f: [50, 136] },
      img: "A banana, ribs drawn toward the hips.", cues: ["Lower back pressed down", "Legs as low as you can keep the back flat"] },
    carry: { a: P(STAND, { e: [112, 70], w: [112, 96], k: [116, 121], f: [120, 150], k2: [104, 121], f2: [100, 150] }), b: P(STAND, { e: [112, 70], w: [112, 96], k: [104, 121], f: [100, 150], k2: [116, 121], f2: [120, 150] }),
      img: "Walk like a queen carrying two suitcases.", cues: ["Tall, shoulders level", "Short, steady steps"] },
    plank: { a: { s: [150, 124], e: [150, 146], w: [168, 146], p: [100, 128], k: [70, 137], f: [40, 146] }, b: { s: [150, 124], e: [150, 146], w: [168, 146], p: [100, 125], k: [70, 136], f: [40, 146] },
      img: "A long string pulls from the crown of your head to your heels.", cues: ["Elbows under the shoulders", "Seat and belly gently tight, breathe"] },
    sideplank: { a: { s: [150, 124], e: [150, 146], w: [168, 146], p: [100, 128], k: [70, 137], f: [40, 146] }, b: { s: [150, 124], e: [150, 146], w: [168, 146], p: [100, 128], k: [70, 137], f: [40, 146], k2: [70, 126], f2: [44, 116] },
      img: "Hips lifted high, like a bridge that does not sag.", cues: ["Lift the top leg from the hip, not the foot", "Neck long, gaze forward"] },
    sidelift: { a: { s: [150, 138], e: [160, 128], w: [170, 140], p: [100, 140], k: [70, 142], f: [40, 144] }, b: { s: [150, 138], e: [160, 128], w: [170, 140], p: [100, 140], k: [70, 142], f: [40, 144], k2: [70, 128], f2: [42, 116] },
      img: "Lengthen the leg away from you before you lift it.", cues: ["Hips stacked, do not roll back", "Slow up, slower down"] },
    plie: { a: P(FRONT, {}), b: P(FRONT, { s: [96, 58], s2: [124, 58], e: [78, 58], w: [62, 62], e2: [142, 58], w2: [158, 62], p: [102, 102], p2: [118, 102], k: [84, 124], k2: [136, 124], f: [90, 150], f2: [130, 150] }),
      img: "The knees open like a fan over the toes; the spine is a column.", cues: ["Turnout from the hips, never the knees", "Heels stay down, rise up through the crown"] },
    releve: { a: P(FRONT, {}), b: up(FRONT, 9),
      img: "A string at the crown lifts you; the floor is pushed away.", cues: ["Weight over the big and second toe", "Seat and inner thighs lifted"] },
    porte: { a: P(FRONT, {}), b: P(FRONT, { e: [98, 26], w: [108, 12], e2: [122, 26], w2: [112, 12] }),
      img: "The arms move from the back, and the breath leads them.", cues: ["Shoulders stay down as the arms rise", "Soft, rounded elbows"] },
    tendu: { a: P(STAND, { e: [126, 60], w: [140, 62] }), b: P(STAND, { e: [126, 60], w: [140, 62], k2: [124, 122], f2: [142, 150] }),
      img: "Brush the floor until only the toes touch, then draw it home.", cues: ["Both knees straight", "Hips stay square and still"] },
    arabesque: { a: P(STAND, { e: [126, 58], w: [142, 54] }), b: { s: [122, 52], e: [140, 56], w: [158, 52], p: [108, 94], k: [110, 121], f: [110, 150], k2: [82, 104], f2: [56, 100] },
      img: "One long line from fingertips to toes.", cues: ["The leg lifts from the seat, not the lower back", "Standing leg strong and pulled up"] },
    attitude: { a: P(STAND, { e: [126, 58], w: [142, 54] }), b: { s: [120, 50], e: [138, 54], w: [154, 50], p: [108, 94], k: [110, 121], f: [110, 150], k2: [82, 100], f2: [76, 80] },
      img: "The lifted knee is higher than the foot, like a curved bough.", cues: ["Knee turned out and lifted", "Chest stays open"] },
    passe: { a: P(FRONT, {}), b: P(FRONT, { e: [98, 26], w: [108, 12], e2: [122, 26], w2: [112, 12], k2: [146, 108], f2: [116, 118] }),
      img: "The standing leg is a pillar; the toe rests at the knee.", cues: ["Hips level", "Pull up through the standing side"] },
    stretch: { a: { s: [104, 60], e: [104, 80], w: [104, 100], p: [104, 106], k: [134, 122], f: [138, 150], k2: [80, 148], f2: [52, 150] }, b: { s: [110, 64], e: [112, 42], w: [114, 24], p: [110, 112], k: [138, 120], f: [138, 150], k2: [80, 148], f2: [52, 150] },
      img: "Breathe out into the stretch, as if you were melting.", cues: ["No bouncing", "Mild pull, never pain"] },
    catcow: { a: { s: [150, 116], m: [124, 108], e: [150, 132], w: [150, 148], p: [96, 116], k: [96, 148], f: [66, 148] }, b: { s: [150, 116], m: [124, 128], e: [150, 132], w: [150, 148], p: [96, 116], k: [96, 148], f: [66, 148] },
      img: "A wave travels through the spine, one vertebra at a time.", cues: ["Breathe in to arch, out to round", "Move slowly"] },
    rotation: { a: { s: [150, 116], e: [150, 132], w: [150, 148], p: [96, 116], k: [96, 148], f: [66, 148] }, b: { s: [150, 116], e: [150, 132], w: [150, 148], e2: [152, 96], w2: [154, 76], p: [96, 116], k: [96, 148], f: [66, 148] },
      img: "Open like a book, the hand reaching for the ceiling.", cues: ["Eyes follow the hand", "Hips stay over the knees"] },
    childcobra: { a: { s: [140, 140], e: [160, 146], w: [182, 148], p: [82, 130], k: [108, 148], f: [70, 148] }, b: { s: [140, 118], e: [146, 134], w: [150, 148], p: [92, 146], k: [62, 148], f: [36, 148] },
      img: "Let the floor hold you.", cues: ["Long, slow breaths", "No strain in the lower back"] },
    legswall: { prop: "wall", a: { s: [112, 146], e: [124, 140], w: [136, 146], p: [160, 146], k: [164, 118], f: [166, 90] }, b: { s: [112, 145], e: [124, 139], w: [136, 145], p: [160, 146], k: [164, 118], f: [166, 90] },
      img: "Rest like still water.", cues: ["Breathe out longer than you breathe in", "Let the legs be heavy"] },
    run: { a: { s: [112, 46], e: [124, 64], w: [134, 56], e2: [100, 66], w2: [92, 80], p: [108, 92], k: [126, 110], f: [116, 134], k2: [100, 122], f2: [86, 146] }, b: { s: [112, 46], e: [100, 66], w: [92, 80], e2: [124, 64], w2: [134, 56], p: [108, 92], k: [100, 122], f: [86, 146], k2: [126, 110], f2: [116, 134] },
      img: "Quick, light feet landing under your hips.", cues: ["Easy enough to talk or pray", "Relaxed shoulders and hands"] },
    handstand: { prop: "wall", a: { s: [116, 114], e: [114, 130], w: [112, 148], p: [140, 92], k: [156, 74], f: [168, 58] }, b: { s: [152, 114], e: [151, 130], w: [150, 148], p: [158, 74], k: [162, 50], f: [164, 24] },
      img: "Push the floor away; stack wrists, shoulders and hips.", cues: ["Ears between the arms", "Belly and seat tight, legs together"] },
    lsit: { a: { s: [110, 110], e: [110, 128], w: [110, 148], p: [110, 136], k: [132, 124], f: [140, 138] }, b: { s: [110, 110], e: [110, 128], w: [110, 148], p: [110, 136], k: [140, 136], f: [170, 136] },
      img: "Press the shoulders down and float the legs forward.", cues: ["Arms locked straight", "Toes pointed, legs long"] },
    dips: { prop: "chair", a: { s: [96, 82], e: [94, 96], w: [90, 110], p: [102, 128], k: [140, 128], f: [150, 150] }, b: { s: [100, 98], e: [80, 104], w: [90, 110], p: [104, 144], k: [140, 136], f: [150, 150] },
      img: "Lower straight down as if into a narrow chimney.", cues: ["Elbows point straight back", "Shoulders away from the ears"] },
    stand: { a: P(STAND, {}), b: up(STAND, 2, ["f"]),
      img: "Stand tall and breathe; the body knows more than you think.", cues: ["Slow breath in through the nose", "Out longer than in"] }
  };

  function pick(name) {
    var n = String(name).toLowerCase();
    var R = [
      [/legs up the wall|breathing/, "legswall"], [/feet up the wall|chest-to-wall|kick-up|freestanding|handstand/, "handstand"],
      [/l-sit/, "lsit"], [/scapula/, "scap"], [/inverted row|one-arm row|row/, "row"], [/pull-up|pulldown|negatives|pull/, "pull"],
      [/pistol|skater/, "pistol"], [/split squat|rear-foot/, "split"], [/chair squat|pulses/, "chairsquat"], [/goblet|squat|hip circles/, "squat"],
      [/romanian|deadlift/, "hinge"], [/push-up|bench press/, "pushup"], [/pallof/, "pallof"], [/calf raise/, "calf"], [/hip thrust/, "hipthrust"],
      [/overhead press|port de bras with light/, "press"], [/dead bug/, "deadbug"], [/hollow/, "hollow"], [/farmer/, "carry"],
      [/side plank/, "sideplank"], [/plank/, "plank"], [/side leg/, "sidelift"], [/plié/, "plie"], [/relevé/, "releve"], [/port de bras/, "porte"],
      [/tendu/, "tendu"], [/attitude/, "attitude"], [/arabesque/, "arabesque"], [/passé/, "passe"], [/dips/, "dips"],
      [/cobra|child/, "childcobra"], [/cat and cow/, "catcow"], [/thoracic/, "rotation"], [/stretch|figure-four/, "stretch"],
      [/walk|run|strides|easy|hard|cool-down/, "run"]
    ];
    for (var i = 0; i < R.length; i++) if (R[i][0].test(n)) return R[i][1];
    return "stand";
  }

  function head(o) {
    var top = o.s2 ? [(o.s[0] + o.s2[0]) / 2, (o.s[1] + o.s2[1]) / 2] : o.s, bot = o.p2 ? [(o.p[0] + o.p2[0]) / 2, (o.p[1] + o.p2[1]) / 2] : (o.m || o.p);
    var dx = top[0] - bot[0], dy = top[1] - bot[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
    return [top[0] + dx / L * 13, top[1] + dy / L * 13];
  }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function lines(o) {
    var f = !!o.s2, s2 = o.s2 || o.s, p2 = o.p2 || o.p;
    var L = [];
    L.push(f ? [mid(o.s, o.s2), mid(o.p, o.p2)] : (o.m ? [o.s, o.m, o.p] : [o.s, o.p]));
    if (f) { L.push([o.s, o.s2]); L.push([o.p, o.p2]); }
    L.push([o.s, o.e, o.w]); L.push([s2, o.e2 || o.e, o.w2 || o.w]);
    L.push([o.p, o.k, o.f]); L.push([p2, o.k2 || o.k, o.f2 || o.f]);
    return L.map(function (pts) { return pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); });
  }
  function norm(a, b) {
    var keys = {}, k; for (k in a) keys[k] = 1; for (k in b) keys[k] = 1;
    var A = {}, B = {};
    for (k in keys) { A[k] = a[k] || b[k]; B[k] = b[k] || a[k]; }
    ["e2", "w2", "k2", "f2"].forEach(function (k2) { if (!A[k2] && !B[k2]) return; var base = k2[0]; A[k2] = A[k2] || A[base]; B[k2] = B[k2] || B[base]; });
    return [A, B];
  }
  var PROPS = {
    bar: '<line x1="80" y1="12" x2="140" y2="12" class="prop"/>',
    bench: '<rect x="36" y="100" width="40" height="12" rx="3" class="prop"/><line x1="44" y1="112" x2="44" y2="150" class="prop"/><line x1="68" y1="112" x2="68" y2="150" class="prop"/>',
    chair: '<rect x="56" y="108" width="40" height="6" rx="2" class="prop"/><line x1="60" y1="114" x2="60" y2="150" class="prop"/><line x1="92" y1="114" x2="92" y2="150" class="prop"/><line x1="60" y1="108" x2="60" y2="70" class="prop"/>',
    wall: '<line x1="172" y1="10" x2="172" y2="150" class="prop"/>'
  };

  function svg(name) {
    var id = pick(name), m = M[id], ab = norm(m.a, m.b), A = lines(ab[0]), B = lines(ab[1]), hA = head(ab[0]), hB = head(ab[1]);
    var anim = function (attr, a, b) { return '<animate attributeName="' + attr + '" values="' + a + ";" + b + ";" + a + '" dur="3.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>'; };
    var s = '<svg viewBox="0 0 220 160" role="img" aria-label="Line drawing of the movement: ' + String(name).replace(/[<>"&]/g, "") + '" style="width:100%;max-width:340px;display:block;margin:4px auto;background:#F6FBF7;border-radius:12px">' +
      '<style>.fig{fill:none;stroke:#B8954A;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.prop{fill:none;stroke:#C9D9E8;stroke-width:2}.gr{stroke:#E8D9B0;stroke-width:1.5}</style>' +
      '<line x1="14" y1="151" x2="206" y2="151" class="gr"/>' + (PROPS[m.prop] || "");
    A.forEach(function (a, i) { s += '<polyline class="fig" points="' + a + '">' + anim("points", a, B[i]) + "</polyline>"; });
    s += '<circle class="fig" r="8" cx="' + hA[0].toFixed(1) + '" cy="' + hA[1].toFixed(1) + '">' + anim("cx", hA[0].toFixed(1), hB[0].toFixed(1)) + anim("cy", hA[1].toFixed(1), hB[1].toFixed(1)) + "</circle></svg>";
    return s;
  }
  function model(name) { var m = M[pick(name)]; return { image: m.img, cues: m.cues.slice() }; }
  window.IL_MOVES = { svg: svg, model: model, pick: pick };
})();
