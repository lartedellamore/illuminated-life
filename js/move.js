/* Illuminated Life · the daily thirty
   Thirty minutes of movement for field 1, Body and Mind: loosen, barre, core, lengthen.
   Words and drawings only. Each figure is a small line drawing that moves between two positions.
   Nothing here is counted, timed or kept: the app lights and never scores. */

window.IL = window.IL || {};

IL.MOVE = (function () {
  /* A pose is a set of joints in a 200 by 130 box, floor at y 114:
     h head, n neck, s middle of the spine (optional), p hips, e/w elbow and wrist, k/f knee and ankle, t toes (optional).
     1 is the near limb, 2 the far one; a missing 2 copies 1. */
  const FLOOR = `<path class="pr" d="M14 114.5H186"/>`;
  const BARRE = FLOOR + `<path class="pr" d="M30 114V62M170 114V62M24 62H176"/>`;
  const FIGS = {
    catcow: { pr: FLOOR, d: 3.2, alt: "On hands and knees, the back arches and then rounds",
      a: { h: [143, 70], n: [130, 80], s: [108, 89], p: [86, 80], e1: [130, 96], w1: [130, 112], k1: [86, 110], f1: [60, 111] },
      b: { h: [141, 91], n: [130, 80], s: [108, 67], p: [86, 80], e1: [130, 96], w1: [130, 112], k1: [86, 110], f1: [60, 111] } },
    lungerot: { pr: FLOOR, d: 3.4, alt: "In a deep lunge with both hands down, one arm opens to the ceiling",
      a: { h: [135, 67], n: [124, 72], p: [100, 94], e1: [123, 92], w1: [121, 112], k1: [128, 86], f1: [128, 112], k2: [76, 102], f2: [52, 110] },
      b: { h: [133, 62], n: [122, 70], p: [100, 94], e1: [122, 53], w1: [120, 36], e2: [123, 92], w2: [121, 112], k1: [128, 86], f1: [128, 112], k2: [76, 102], f2: [52, 110] } },
    rolldown: { pr: FLOOR, d: 4, alt: "Standing, the spine rolls down towards the floor and up again",
      a: { h: [100, 15], n: [100, 26], s: [100, 43], p: [100, 60], e1: [100, 44], w1: [100, 61], k1: [100, 86], f1: [100, 112] },
      b: { h: [115, 96], n: [114, 85], s: [111, 66], p: [96, 60], e1: [115, 98], w1: [115, 110], k1: [100, 86], f1: [100, 112] } },
    swing: { pr: BARRE, d: 1.7, alt: "Holding a barre, one straight leg swings forward and back",
      a: { h: [100, 15], n: [100, 26], p: [100, 60], e1: [92, 42], w1: [88, 58], e2: [108, 45], w2: [104, 62], k1: [124, 56], f1: [148, 52], k2: [100, 86], f2: [100, 112] },
      b: { h: [101, 15], n: [101, 26], p: [100, 60], e1: [93, 42], w1: [90, 58], e2: [108, 45], w2: [104, 62], k1: [82, 78], f1: [62, 93], k2: [100, 86], f2: [100, 112] } },
    plie: { pr: FLOOR, d: 3, alt: "Seen from the front, with feet wide, the knees bend outward and straighten",
      a: { h: [100, 17], n: [100, 28], p: [100, 62], e1: [83, 32], w1: [66, 36], e2: [117, 32], w2: [134, 36], k1: [89, 87], f1: [78, 112], k2: [111, 87], f2: [122, 112] },
      b: { h: [100, 35], n: [100, 46], p: [100, 80], e1: [83, 50], w1: [66, 54], e2: [117, 50], w2: [134, 54], k1: [74, 88], f1: [78, 112], k2: [126, 88], f2: [122, 112] } },
    tendu: { pr: BARRE, d: 2.4, alt: "At the barre, one foot slides forward along the floor to a point and returns",
      a: { h: [100, 15], n: [100, 26], p: [100, 60], e1: [92, 42], w1: [88, 58], e2: [108, 45], w2: [104, 62], k1: [101, 85], f1: [101, 110], t1: [112, 113], k2: [100, 85], f2: [100, 110], t2: [111, 113] },
      b: { h: [100, 15], n: [100, 26], p: [100, 60], e1: [92, 42], w1: [88, 58], e2: [108, 45], w2: [104, 62], k1: [112, 85], f1: [124, 109], t1: [134, 113], k2: [100, 85], f2: [100, 110], t2: [111, 113] } },
    fondu: { pr: BARRE, d: 3.2, alt: "At the barre, the standing knee bends and straightens as the other leg unfolds forward",
      a: { h: [98, 23], n: [98, 34], p: [98, 68], e1: [90, 50], w1: [86, 66], e2: [107, 50], w2: [108, 62], k1: [115, 85], f1: [104, 105], k2: [110, 89], f2: [100, 112] },
      b: { h: [100, 15], n: [100, 26], p: [100, 60], e1: [92, 42], w1: [88, 58], e2: [108, 45], w2: [108, 62], k1: [121, 76], f1: [142, 92], k2: [100, 86], f2: [100, 112] } },
    releve: { pr: BARRE, d: 2.6, alt: "At the barre, the heels rise high and lower slowly",
      a: { h: [100, 19], n: [100, 30], p: [100, 60], e1: [107, 46], w1: [112, 61], k1: [100, 85], f1: [100, 110], t1: [111, 113], t2: [111, 113] },
      b: { h: [102, 11], n: [102, 22], p: [102, 52], e1: [110, 40], w1: [112, 61], k1: [102, 77], f1: [102, 102], t1: [111, 113], t2: [111, 113] } },
    arabesque: { pr: BARRE, d: 2.6, alt: "At the barre, one straight leg lifts behind",
      a: { h: [108, 16], n: [106, 27], p: [100, 60], e1: [120, 32], w1: [136, 34], e2: [112, 45], w2: [116, 62], k1: [80, 76], f1: [58, 90], k2: [100, 86], f2: [100, 112] },
      b: { h: [114, 18], n: [111, 29], p: [100, 60], e1: [125, 32], w1: [141, 33], e2: [114, 46], w2: [116, 62], k1: [75, 54], f1: [50, 46], k2: [100, 86], f2: [100, 112] } },
    hollow: { pr: FLOOR, d: 3, alt: "Lying on the back, shoulders and straight legs held just off the floor",
      a: { h: [60, 96], n: [70, 99], p: [100, 107], e1: [56, 90], w1: [42, 85], k1: [124, 100], f1: [148, 93] },
      b: { h: [60, 92], n: [70, 96], p: [100, 107], e1: [56, 85], w1: [42, 78], k1: [124, 97], f1: [148, 87] } },
    sideplank: { pr: FLOOR, d: 3, alt: "Side plank on a straight arm, hips lifting, the other arm reaching up",
      a: { h: [142, 70], n: [130, 76], p: [92, 99], e1: [130, 58], w1: [130, 41], e2: [130, 94], w2: [130, 112], k1: [71, 106], f1: [50, 112] },
      b: { h: [142, 67], n: [130, 74], p: [92, 88], e1: [130, 56], w1: [130, 39], e2: [130, 93], w2: [130, 112], k1: [71, 100], f1: [50, 112] } },
    birddog: { pr: FLOOR, d: 3.6, alt: "On hands and knees, one arm reaches forward as the opposite leg reaches back",
      a: { h: [142, 73], n: [130, 80], p: [86, 80], e1: [131, 96], w1: [132, 112], e2: [130, 96], w2: [130, 112], k1: [88, 110], f1: [62, 111], k2: [86, 110], f2: [60, 111] },
      b: { h: [142, 72], n: [130, 80], p: [86, 80], e1: [147, 78], w1: [164, 76], e2: [130, 96], w2: [130, 112], k1: [62, 80], f1: [38, 80], k2: [86, 110], f2: [60, 111] } },
    backext: { pr: FLOOR, d: 3.2, alt: "Lying face down, the chest, arms and legs lift a little off the floor and lower",
      a: { h: [145, 104], n: [134, 107], p: [100, 108], e1: [150, 107], w1: [166, 108], k1: [74, 108], f1: [48, 109] },
      b: { h: [144, 91], n: [133, 97], p: [100, 108], e1: [149, 92], w1: [165, 88], k1: [74, 105], f1: [48, 98] } },
    lunge: { pr: FLOOR, d: 3.2, alt: "Kneeling lunge with the arms raised, hips sinking forward",
      a: { h: [103, 47], n: [102, 58], p: [100, 92], e1: [104, 41], w1: [106, 24], k1: [128, 86], f1: [128, 112], k2: [76, 110], f2: [50, 111] },
      b: { h: [109, 51], n: [108, 62], p: [107, 96], e1: [111, 45], w1: [114, 28], k1: [132, 87], f1: [128, 112], k2: [76, 110], f2: [50, 111] } },
    half: { pr: FLOOR, d: 3.2, alt: "Kneeling with the front leg straight, the body folding over it",
      a: { h: [116, 49], n: [108, 57], p: [86, 84], e1: [113, 75], w1: [114, 93], k1: [110, 98], f1: [136, 110], t1: [139, 99], k2: [84, 110], f2: [58, 111] },
      b: { h: [127, 66], n: [117, 70], p: [86, 84], e1: [124, 86], w1: [130, 102], k1: [110, 98], f1: [136, 110], t1: [139, 99], k2: [84, 110], f2: [58, 111] } },
    split: { pr: FLOOR + `<rect class="pr blk" x="101" y="97" width="13" height="16" rx="2"/>`, d: 3.4, alt: "A front split with the hands resting on blocks, hips lowering",
      a: { h: [100, 51], n: [100, 62], p: [100, 96], e1: [104, 79], w1: [107, 95], k1: [125, 103], f1: [151, 110], k2: [75, 104], f2: [49, 110] },
      b: { h: [100, 59], n: [100, 70], p: [100, 104], e1: [106, 84], w1: [107, 95], k1: [126, 108], f1: [152, 111], k2: [74, 109], f2: [48, 111] } },
    pancake: { pr: FLOOR, d: 3.4, alt: "Seen from the front, sitting with the legs wide, the body folding forward between them",
      a: { h: [100, 59], n: [100, 70], p: [100, 104], e1: [92, 86], w1: [94, 102], e2: [108, 86], w2: [106, 102], k1: [74, 106], f1: [48, 108], k2: [126, 106], f2: [152, 108] },
      b: { h: [100, 78], n: [100, 87], p: [100, 104], e1: [87, 94], w1: [82, 106], e2: [113, 94], w2: [118, 106], k1: [74, 106], f1: [48, 108], k2: [126, 106], f2: [152, 108] } }
  };

  const PARTS = [
    { t: "Loosen", min: 5, tone: "f2", lead: "Wake the spine and the hips before asking anything of them.", ex: [
      ["catcow", "Cat and cow", "1 minute", ["Arch as you breathe in, round as you breathe out.", "Move the whole spine, one bone at a time."]],
      ["lungerot", "Lunge with rotation", "1 minute each side", ["Both hands inside the front foot, back leg long.", "Open one arm to the ceiling and follow it with your eyes."]],
      ["rolldown", "Roll down", "1 minute", ["Chin to chest, then let the spine pour forward. Knees soft.", "Roll up from the tailbone. The head arrives last."]],
      ["swing", "Leg swings", "30 seconds each leg", ["Hold a barre or a wall. Loose and controlled, a little higher each time.", "The leg moves. The spine does not."]]] },
    { t: "Barre", min: 10, tone: "f4", lead: "Slow and exact. A chair back or a windowsill serves as a barre.", ex: [
      ["plie", "Plié in second", "2 minutes", ["Feet wide, turned out from the hips, knees over the toes.", "Three counts down, three counts up, spine tall."]],
      ["tendu", "Tendu", "1 minute each leg", ["Slide the foot out along the floor until only the toes touch.", "Both legs straight, hips still. Draw it home with the inner thigh."]],
      ["fondu", "Fondu", "1 minute each leg", ["Bend the standing knee as the other foot comes to the ankle.", "Straighten both legs at the same moment, like one breath."]],
      ["releve", "Relevé", "2 minutes", ["Rise straight up through the centre of the foot.", "Lower in three counts. The slow way down does the work."]],
      ["arabesque", "Arabesque lifts", "1 minute each leg", ["Lift the leg behind you from the back of the thigh, hips facing forward.", "Small and high is better than big and swung."]]] },
    { t: "Core", min: 6, tone: "f3", lead: "Two rounds of the four, unhurried.", ex: [
      ["hollow", "Hollow hold", "30 seconds", ["Lower back pressed into the floor the whole time.", "If it lifts, raise the legs or bend the knees."]],
      ["sideplank", "Side plank", "30 seconds each side", ["One line from heels to head, hips high.", "Knees down is a good place to begin."]],
      ["birddog", "Bird dog", "6 slow reaches each side", ["Reach one arm forward and the opposite leg back.", "Keep the hips level, as if carrying a full cup on your back."]],
      ["backext", "Back extension", "8 slow lifts", ["Lift chest, arms and legs a little, and lengthen more than you lift.", "Eyes to the floor, neck long."]]] },
    { t: "Lengthen", min: 9, tone: "f1", lead: "Last, when the body is warm. Breathe out slowly in every hold.", ex: [
      ["lunge", "Low lunge", "1 minute each side", ["Tuck the tailbone under, then let the hips sink forward.", "You should feel the front of the back hip."]],
      ["half", "Half split", "1 minute each side", ["Hips above the back knee, front leg straight, toes up.", "Fold from the hips with a long back."]],
      ["split", "Front split on blocks", "90 seconds each side", ["Hands on blocks or books beside the hips, so you can rest in it.", "Both hip bones face forward. Square and higher is better than twisted and lower."]],
      ["pancake", "Pancake fold", "2 minutes", ["Sit on a folded towel if the lower back rounds. Knees and toes point up.", "Walk the hands forward and lead with the chest."]]] }
  ];

  const still = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const pts = (p, keys) => keys.filter((k) => p[k]).map((k) => p[k][0] + "," + p[k][1]).join(" ");
  const full = (p) => Object.assign({ e2: p.e1, w2: p.w1, k2: p.k1, f2: p.f1 }, p);
  const SPLINE = `calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite"`;

  function figure(id) {
    const f = FIGS[id]; if (!f) return "";
    const a = full(f.a), b = full(f.b), calm = still();
    const line = (cls, keys) => { const A = pts(a, keys), B = pts(b, keys);
      return `<polyline class="${cls}" points="${calm ? B : A}">${calm || A === B ? "" : `<animate attributeName="points" dur="${f.d}s" values="${A};${B};${A}" ${SPLINE}/>`}</polyline>`; };
    const head = calm ? `<circle class="hd" r="7.5" cx="${b.h[0]}" cy="${b.h[1]}"/>`
      : `<circle class="hd" r="7.5" cx="${a.h[0]}" cy="${a.h[1]}"><animate attributeName="cx" dur="${f.d}s" values="${a.h[0]};${b.h[0]};${a.h[0]}" ${SPLINE}/><animate attributeName="cy" dur="${f.d}s" values="${a.h[1]};${b.h[1]};${a.h[1]}" ${SPLINE}/></circle>`;
    return `<svg class="mv-fig" viewBox="0 0 200 130" role="img" aria-label="${f.alt}">${f.pr}${line("far", ["n", "e2", "w2"])}${line("far", ["p", "k2", "f2", "t2"])}${line("near", ["n", "s", "p"])}${line("near", ["p", "k1", "f1", "t1"])}${line("near", ["n", "e1", "w1"])}${head}</svg>`;
  }

  function screen() {
    let n = 0;
    const bar = `<div class="mv-bar" role="img" aria-label="${PARTS.map((p) => p.t + " " + p.min + " minutes").join(", ")}">${PARTS.map((p) => `<div class="${p.tone}" style="flex:${p.min}"><b>${p.min} min</b>${p.t}</div>`).join("")}</div>`;
    const parts = PARTS.map((p) => `<div class="pane pad mv-part"><p class="mv-eye ${p.tone}">${p.min} minutes</p><h2 class="h2">${p.t}</h2><p class="note">${p.lead}</p>
      ${p.ex.map(([id, name, dose, cues]) => `<div class="mv-ex">${figure(id)}<div><h3 class="h3">${++n}. ${name}</h3><p class="mv-dose">${dose}</p><ul class="mv-cues">${cues.map((c) => `<li>${c}</li>`).join("")}</ul></div></div>`).join("")}</div>`).join("");
    return `<h1 class="h1">The daily thirty</h1>
      <p class="lede">Thirty minutes in the morning, six days a week: loosen, align, steady, lengthen.</p>
      ${bar}
      <div class="pane quiet pad"><p>This is a practice and not a test. It should leave you fresher than it found you. Nothing here is counted.</p>
        <p>Stretch to a strong pull and never to sharp pain. Do not bounce.</p>
        <p>On a day with a dance class or heavy training for the legs, keep only <b>Loosen</b> and <b>Lengthen</b>. Rest on the seventh day.</p></div>
      ${still() ? "" : `<p><button class="pill" type="button" data-mv-toggle aria-pressed="false">Pause the figures</button></p>`}
      ${parts}
      <p class="note">The figures are simple drawings that show the shape of each movement. They cannot see your body. A teacher's eye, even once, is worth more than any drawing.</p>
      <p class="care">If exercise has ever been a place of illness for you, choose your practice here with your clinician.</p>`;
  }

  // Pause and play. The figures are SVG animations, so each drawing can be stopped where it stands.
  if (typeof document !== "undefined") document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest("[data-mv-toggle]") : null; if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    document.querySelectorAll("svg.mv-fig").forEach((s) => { try { on ? s.pauseAnimations() : s.unpauseAnimations(); } catch (err) {} });
    b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "Play the figures" : "Pause the figures";
  });

  return { screen, figure, PARTS };
})();
