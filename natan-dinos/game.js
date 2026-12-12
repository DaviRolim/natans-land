const el = (id) => document.getElementById(id);
const game = el("game");
const narrow = () => W <= H;
const heroHeight = () => 222 * Math.sqrt(unit);
const eggHeight = () => 142 * Math.pow(unit, 0.81);

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

let mode = "title",
  paused = false,
  time = 0,
  age = 0,
  idle = 0,
  intro = [],
  effects = [];
let lang = "pt",
  area = 0,
  round = 0,
  pack = [],
  order = [],
  target,
  answer,
  choices = [],
  selected;
let attempts = 0,
  stars = [],
  tipAt = 0,
  lastSide = 1,
  foodOrder = [],
  promptKey = "",
  hint = false;
const held = new Map();
const hero = { x: 0.32, y: 0, vy: 0, jumps: 0, dir: 1, goal: null, step: 0 };
const scenery = ["ilha", "pomar", "gruta", "noite"];
const words = (pt, en) => (lang === "pt" ? pt : en);
const names = () =>
  words(["Cores", "Frutas", "Formas", "Estrelas"], ["Colors", "Fruit", "Shapes", "Stars"]);
const colorName = (id) => words(colors, ["green", "blue", "pink"])[id];
const foodName = (id) =>
  words(
    ["maçã", "uva", "banana", "morango", "melancia", "abacaxi"],
    ["apple", "grape", "banana", "strawberry", "watermelon", "pineapple"],
  )[id];
const shapeName = (id) =>
  words(
    ["círculo", "triângulo", "quadrado", "estrela", "coração"],
    ["circle", "triangle", "square", "star", "heart"],
  )[id];
const say = (key) => sound.say(lang + "-" + key);
const choosing = () => ["eggs", "fruit", "give", "shapes", "count"].includes(mode);
const menuOpen = () => !el("places").hidden;
const muted = () => el("sound").getAttribute("aria-pressed") === "false";
const hudY = () => (W < 1040 ? 134 : 79);

function translate() {
  document.documentElement.lang = words("pt-BR", "en");
  document.title = words("Natan e a Ilha dos Dinos", "Natan and the Dino Island");
  el("language").textContent = lang.toUpperCase();
  el("play").querySelector("span").textContent =
    mode === "party" ? words("DE NOVO", "AGAIN") : words("JOGAR", "PLAY");
  el("home").textContent = words("Início", "Home");
  el("resume").textContent = words("Continuar", "Resume");
  el("paused").querySelector("h1").textContent = words("Pausa", "Paused");
  const labels = {
    language: ["Switch to English", "Mudar para português"],
    atlas: ["Explorar a ilha", "Explore the island"],
    sound: ["Som", "Sound"],
    pause: ["Pausar", "Pause"],
    full: ["Tela cheia", "Fullscreen"],
    jump: ["Pular", "Jump"],
    left: ["Esquerda", "Left"],
    right: ["Direita", "Right"],
    closeMap: ["Voltar", "Back"],
  };
  for (const [id, text] of Object.entries(labels)) el(id).setAttribute("aria-label", words(...text));
  canvas.setAttribute(
    "aria-label",
    words(
      "Toque para escolher ou use as setas e pule para confirmar.",
      "Tap to choose or use the arrow keys and jump to confirm.",
    ),
  );
  el("places").querySelector("h1").textContent = words("Vamos explorar?", "Let's explore!");
  document
    .querySelectorAll("[data-area]")
    .forEach((b, i) => (b.querySelector("span").textContent = names()[i]));
  if (choosing()) el("status").textContent = question();
}
function enter(next) {
  mode = next;
  game.dataset.scene = next;
  age = idle = 0;
  selected = null;
  hero.goal = null;
  tipAt = 0;
  const playing = next !== "title" && next !== "party";
  el("controls").hidden = el("pause").hidden = !playing;
  el("action").hidden = playing;
  if (!playing) release();
  el("status").textContent = "";
  translate();
}
function start(place = 0) {
  sound.unlock();
  sound.chime([523, 659, 784], 0.07);
  pack = [];
  effects = [];
  Object.assign(hero, { x: 0.32, y: 0, vy: 0, jumps: 0, dir: 1, goal: null, step: 0 });
  beginArea(place);
}
function beginArea(place) {
  area = place;
  round = 0;
  lastSide = hero.x < 0.5 ? -1 : 1;
  if (area === 4) {
    enter("party");
    say("win");
    sound.chime([523, 659, 784, 1047], 0.14);
    confetti();
    return;
  }
  if (area && !pack.length)
    pack = babies.map((_, id) => ({
      id,
      x: hero.x + Math.min(0.165, (133 * unit) / W) * (3 - id),
      dir: 1,
      hop: 0,
      bounce: 0,
    }));
  if (area === 0) order = shuffle([0, 1, 2]);
  if (area === 1) {
    // Each dinosaur gets two different snacks. The first order teaches the two-step rule.
    order = [1, ...shuffle([0, 2]), ...shuffle([0, 1, 2])];
    foodOrder = [1, ...shuffle([0, 2, 3, 4, 5])];
  }
  if (area === 2) order = shuffle([0, 1, 2, 3, 4]);
  if (area === 3) order = [...shuffle([1, 2, 3]), ...shuffle([4, 5])];
  nextRound();
}
function question() {
  const color = colorName(target);
  if (mode === "eggs") return words("Cadê o ovo " + color + "?", "Find the " + color + " egg!");
  if (mode === "fruit")
    return words(
      "Pegue " +
        (answer === 3 || answer === 5 ? "um " : "uma ") +
        foodName(answer) +
        " para o dinossauro " +
        color +
        "!",
      "Pick " + (answer === 0 ? "an " : "a ") + foodName(answer) + " for the " + color + " dinosaur!",
    );
  if (mode === "give")
    return words(
      "Dê a fruta ao dinossauro " + color + "!",
      "Give the fruit to the " + color + " dinosaur!",
    );
  if (mode === "shapes")
    return words(
      "Encontre " + (answer === 3 ? "a " : "o ") + shapeName(answer) + "!",
      "Find the " + shapeName(answer) + "!",
    );
  return words("Quantas estrelas você vê?", "How many stars can you see?");
}
function ask(next, key, pool, correct) {
  if (next === "give") {
    hero.x = hero.x < 0.5 ? 0.335 : 0.665;
    hero.y = hero.vy = hero.jumps = hero.step = 0;
  }
  answer = correct;
  const rest = shuffle(pool.filter((id) => id !== answer)).slice(0, 2);
  choices = shuffle([...rest, answer]).map((id, i) => ({ id, x: [0.17, 0.5, 0.83][i], wiggle: 0 }));
  attempts = 0;
  hint = false;
  promptKey = key;
  enter(next);
  say(key);
}
function nextRound() {
  if (round >= order.length) {
    beginArea(area + 1);
    return;
  }
  target = order[round];
  if (area === 0) ask("eggs", "egg" + target, [0, 1, 2], target);
  if (area === 1) ask("fruit", "pick" + foodOrder[round] + target, [0, 1, 2, 3, 4, 5], foodOrder[round]);
  if (area === 2) ask("shapes", "find" + target, [0, 1, 2, 3, 4], target);
  if (area === 3) {
    stars = Array.from({ length: target }, (_, i) => ({ i, n: 0 }));
    ask("count", "count", round < 3 ? [1, 2, 3] : [1, 2, 3, 4, 5], target);
  }
}
function choiceY(item) {
  if (mode === "give" || mode === "fed") return floorY - dinoSize() * 0.46 - 28;
  if (mode === "eggs" || mode === "hatch") {
    const normal = W < 915 ? floorY - heroHeight() - 36 - eggHeight() / 2 : floorY - eggHeight() / 2;
    return (
      normal + (floorY - eggHeight() / 2 - normal) * (mode === "hatch" ? clamp(age / 0.24, 0, 1) : 0)
    );
  }
  if (mode === "count" || mode === "counted") return W < 1040 ? 353 : 292;
  return (W < 915 ? 309 : 257) + Math.sin(time * 2 + item.x * 9) * 9;
}
const dinoSize = () => Math.min(W * 0.218, 193);
const optionRadius = () => Math.min(W * 0.115, mode === "count" ? 54 : 74);
const correctItem = () => choices.find((f) => f.id === answer);
function tryChoice(item) {
  idle = 0;
  tipAt = 0;
  if (item.id !== answer) {
    item.wiggle = time + 0.6;
    attempts++;
    hint = true;
    const names = { eggs: "color", give: "dino", fruit: "food", shapes: "shape", count: "" };
    say(names[mode] + item.id);
    tipAt = time + 1.65;
    selected = null;
    hero.goal = null;
    return;
  }
  selected = item;
  const distance =
    mode === "give" ? Math.min(W * 0.165, dinoSize() * 0.85) : mode === "eggs" ? eggHeight() * 0.86 : 0;
  const side = item.x < 0.3 ? -1 : item.x > 0.7 ? 1 : hero.x < 0.5 ? 1 : -1;
  hero.goal = item.x - (side * distance) / W;
}
function resolveChoice() {
  const item = selected;
  const x = W * item.x,
    y = choiceY(item);
  hero.dir = item.x < hero.x ? -1 : 1;
  if (mode === "eggs") {
    hero.jumps = hero.y = hero.vy = hero.step = 0;
    enter("hatch");
    say("color" + target);
    sound.pop();
    return;
  }
  burst(x, y, "shine", 16);
  sound.chime([659, 784, 988]);
  if (mode === "fruit") {
    say("food" + answer);
    enter("carry");
  } else if (mode === "give") {
    const baby = pack.find((d) => d.id === target);
    effects.push({
      kind: "snack",
      food: foodOrder[round],
      x: hero.x * W,
      y: floorY - heroHeight() * 0.73,
      age: 0,
      life: 0.48,
      baby,
    });
    enter("fed");
    say("nice");
  } else if (mode === "shapes") {
    enter("found");
    say("shape" + answer);
    if (round === order.length - 1) confetti();
  } else {
    enter("counted");
    say(answer);
    for (const star of stars) {
      const [sx, sy] = starPosition(star);
      burst(sx, sy, "shine", 6);
    }
  }
}
function confirmNearby() {
  if (!choosing() || selected) return;
  const item = choices.find((o) => Math.abs(o.x - hero.x) < 0.145);
  if (item) tryChoice(item);
}
function starPosition(star) {
  const gap = Math.min(101, W / (stars.length + 0.5));
  return [
    W / 2 + (star.i - (stars.length - 1) / 2) * gap,
    (W < 1040 ? 236 : 165) + Math.sin(star.i * 2.5 + time * 1.5) * 11,
  ];
}

function jump() {
  if (!choosing() || hero.jumps >= 2) return;
  hero.jumps++;
  hero.vy = hero.jumps === 1 ? 780 : 610;
  sound.jump();
}
function release() {
  held.clear();
  document.querySelectorAll(".held").forEach((b) => b.classList.remove("held"));
}
function pause(value) {
  paused = value;
  el("paused").hidden = !value;
  release();
  if (value) sound.suspend();
  else sound.unlock();
}
function burst(x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * TAU;
    const v = (90 + Math.random() * 170) * Math.sqrt(unit);
    effects.push({
      kind,
      x,
      y,
      age: 0,
      life: 0.48 + Math.random() * 0.45,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 95,
      size: 6 + Math.random() * 10,
    });
  }
}
function confetti() {
  const inks = ["#ff5781", "#ffff75", "#5cfafe", "#acfa50", "#b979ff", "#ff9526"];
  for (let i = 0; i < 65; i++)
    effects.push({
      kind: "paper",
      x: Math.random() * W,
      y: -Math.random() * 205,
      vx: Math.random() * 140 - 70,
      vy: 135 + Math.random() * 165,
      age: 0,
      life: 4.6,
      color: inks[i % 6],
    });
}
function showEffects(dt) {
  for (const p of effects) {
    p.age += dt;
    const k = Math.min(1, p.age / p.life);
    c.save();
    if (p.kind === "snack") {
      const x = p.x + (p.baby.x * W - p.x) * k;
      const y = p.y + (floorY - 54 * unit - p.y) * k - 80 * Math.sin(Math.PI * k);
      fruitIcon(p.food, x, y, optionRadius() * (0.78 - 0.5 * k));
      if (k === 1) {
        p.baby.bounce = 0.45;
        burst(x, y, "heart", 4);
        sound.pop();
      }
    } else if (p.kind === "paper") {
      c.translate(p.x + Math.sin(p.age * 3) * p.vx, p.y + p.age * p.vy);
      c.rotate(p.age * 4);
      c.fillStyle = p.color;
      c.fillRect(-5, -7, 10, 14 * Math.sin(p.age * 7));
    } else {
      const x = p.x + p.vx * p.age,
        y = p.y + p.vy * p.age + 135 * p.age ** 2;
      c.globalAlpha = 1 - k * k;
      if (p.kind === "heart") heart(x, y, p.size);
      else sparkle(x, y, p.size * (1 + k), "#fff59d");
    }
    c.restore();
  }
  effects = effects.filter((p) => p.age < p.life);
}

function walk(dt, land = false) {
  const input =
    land || selected
      ? 0
      : Number([...held.values()].includes("right")) - Number([...held.values()].includes("left"));
  const speed = clamp(450 / W, 0.31, 0.68);
  if (input) selected = null;
  const distance = hero.goal === null ? 0 : hero.goal - hero.x;
  const change = input ? input * speed * dt : clamp(distance, -speed * dt, speed * dt);
  const edge = (heroHeight() * 0.33) / W;
  const old = hero.x;
  hero.x = clamp(old + change, edge, 1 - edge);
  if (Math.abs(change) > 0) hero.dir = Math.sign(change);
  const walking = Math.abs(old - hero.x) > 0.00001;
  if (hero.goal !== null && (Math.abs(hero.x - hero.goal) < 0.001 || !walking)) hero.goal = null;
  if (walking && !hero.jumps) {
    const prev = hero.step;
    hero.step = (prev + dt * 3.65) % 1;
    if (hero.step < prev) sound.step();
  } else hero.step = 0;
  if (hero.jumps) {
    hero.vy -= 2050 * dt;
    hero.y += hero.vy * dt;
    if (hero.y <= 0) {
      hero.jumps = hero.y = hero.vy = 0;
      sound.step();
    }
  }

  if (selected && hero.goal === null) {
    if (["fruit", "shapes", "count"].includes(mode)) {
      if (!hero.jumps) jump();
      if (hero.y < 48) return;
    }
    resolveChoice();
  }
}
function follow(dt) {
  const gap = Math.min(0.165, (133 * unit) / W);
  if (hero.x < 0.46) lastSide = -1;
  if (hero.x > 0.54) lastSide = 1;
  pack.forEach((d, i) => {
    const behind = hero.x - lastSide * (pack.length - i) * gap;
    const delta = clamp(behind, 0.07, 0.93) - d.x;
    d.x += delta * (1 - Math.exp(-dt * 6));
    d.dir = delta < -0.006 ? 1 : delta > 0.006 ? -1 : d.x < hero.x ? -1 : 1;
    d.hop = Math.min(1, Math.abs(delta) * 23) * Math.abs(Math.sin(time * 10 + i)) * 28;
    d.bounce = Math.max(0, d.bounce - dt);
  });
}
function update(dt) {
  time += dt;
  age += dt;
  idle += dt;
  if (mode === "title") return;
  sound.music(mode === "party");
  if (mode === "party") {
    if (Math.floor(age / 2.5) > Math.floor((age - dt) / 2.5)) confetti();
    return;
  }
  if (mode === "hatch") {
    if (age > 0.58 && pack.length === round) {
      const x = correctItem().x;
      burst(x * W, floorY - 60 * unit, "shine", 24);
      sound.chirp(target);
      pack.push({ id: target, x, dir: hero.dir, hop: 0, bounce: 0 });
    }
    if (age > 1.95) {
      round++;
      nextRound();
    }
    return;
  }
  if (choosing()) walk(dt);
  else if (hero.jumps) walk(dt, true);
  if (mode === "give" || mode === "fed") {
    for (const d of pack) {
      d.x = choices.find((o) => o.id === d.id).x;
      d.dir = d.x < hero.x ? -1 : 1;
      d.hop = 0;
      d.bounce = Math.max(0, d.bounce - dt);
    }
  } else follow(dt);
  if (mode === "carry" && age > 1.27) ask("give", "give" + target, [0, 1, 2], target);
  if (
    ["fed", "counted", "found"].includes(mode) &&
    age > (mode === "found" && round === 4 ? 2.5 : 1.62)
  ) {
    round++;
    nextRound();
  }
  if (!choosing()) return;
  if (tipAt && time > tipAt) {
    say(promptKey);
    tipAt = 0;
    idle = 0;
  }
  if (idle > 6) hint = true;
  if (idle > 10) {
    say(mode === "count" ? "listen" : promptKey);
    idle = 0;
  }
}

function cover(party) {
  const small = narrow();
  const scale = Math.min(H, W / 1.68);
  const base = small ? 543 : 605;
  const pulse = Math.sin(time * 1.8);
  if (!party) {
    const height = small ? Math.min(W * 0.63, 248) : Math.min(H * 0.61, W * 0.382);
    const y = small ? 284 + height * 0.11 : 229 + height * 0.5;
    sprite(words("titulo", "english"), W / 2, y + 3 * pulse, height);
    for (let i = 0; i < 5; i++) {
      const a = Math.sin(time * 2 + i * 4);
      if (a > 0)
        sparkle(
          W / 2 + height * [-0.4, 0.36, 0.5, -0.22, -0.51][i],
          y - height * [0.84, 0.92, 0.31, 0.08, 0.46][i],
          a * height * 0.05,
        );
    }
  } else {
    label(words("Muito bem,", "Great job,"), W * 0.5, small ? 112 : 79, Math.min(W * 0.118, 68));
    label("Natan!", W * 0.5, small ? 178 : 163, Math.min(W * 0.18, 104), "#ffe044");
  }
  const s = small ? Math.min(263, W * 0.56) : scale;
  const cast = party
    ? [
        ["natan", 0.37, 562, 0.365],
        ["lila", 0.82, 551, 0.337],
        ["rex", 0.15, 560, 0.284],
        ["tri", 0.59, 571, 0.255],
      ]
    : [
        ["natan", 0.197, base, 0.74],
        ["lila", 0.87, base - 26, 0.464],
        ["rex", 0.727, base + 18, 0.36],
        ["tri", 0.86, base + 52, 0.294],
      ];
  if (small) {
    const poses = party
      ? [
          [0.34, 514, 0.87],
          [0.84, 515, 0.67],
          [0.14, 543, 0.51],
          [0.62, 545, 0.5],
        ]
      : [
          [0.239, base, 1],
          [0.82, base - 29, 0.78],
          [0.565, base, 0.64],
          [0.78, base + 20, 0.49],
        ];
    poses.forEach((pose, i) => cast[i].splice(1, 3, ...pose));
  }
  intro = cast.map(([name, x, y, h], i) => {
    const prev = intro[i];
    const leap = prev?.leap || 0;
    const lift = Math.max(0, leap - time);
    const bounce = party ? 34 * Math.abs(Math.sin((age * Math.PI) / 0.416 - i * 0.65)) : 0;
    const size = s * h;
    const bottom = y - bounce - (i === 0 ? 47 : 69) * Math.sin((lift * Math.PI) / 0.54);
    const angle = (party ? 0.078 : 0.017) * Math.sin(time * (party ? 7.5 : 2.05) + i * 1.3);
    const pose = i === 0 && (lift > 0 || party) ? "pulo" : name;
    shadow(W * x, y, size * (i === 0 ? 0.31 : 0.54));
    sprite(pose, W * x, bottom, size, party && i === 2 ? -1 : 1, angle);
    return { name, x: x * W, y: bottom, h: size, leap };
  });
}
function hud() {
  const x = W / 2,
    y = hudY(),
    scale = Math.min(1, W / 535);
  const help = hint || muted();
  const title = (text, color = "#fff9d8") =>
    label(text, x, y, Math.min(58, (510 / text.length) * 1.47) * scale, color);
  if (mode === "eggs" || mode === "hatch") {
    const word = colorName(target).toUpperCase();
    if (help || mode === "hatch") {
      egg(target, x - (word.length * 17 + 35) * scale, y + 39 * scale, 79 * scale);
      label(word, x + 35 * scale, y, 59 * scale, palettes[target][1]);
    } else title(word, palettes[target][1]);
  } else if (area === 1) {
    const food = foodOrder[round],
      name = foodName(food).toUpperCase();
    const showFood = help || mode !== "fruit";
    const text = mode === "fruit" ? name : colorName(target).toUpperCase();
    const size = Math.min(52, 450 / text.length) * scale;
    c.font = size + "px Lilita";
    const half = c.measureText(text).width / 2;
    label(text, x, y, size, mode === "fruit" ? "#fff7bb" : palettes[target][1]);
    if (showFood) fruitIcon(food, x - half - 56 * scale, y, 44 * scale);
    if (mode === "fruit" || help || mode === "fed")
      sprite(babies[target], x + half + 58 * scale, y + 44 * scale, 93 * scale);
  } else if (area === 2) {
    const word = shapeName(answer).toUpperCase();
    title(word);
    if (help || mode === "found") gem(answer, x - (word.length * 16 + 52) * scale, y, 39 * scale);
  } else title(words("Quantas estrelas?", "How many stars?"));
  // A trail of dots shows how many challenges remain at this location.
  const gap = Math.min(32, W * 0.049);
  for (let i = 0; i < order.length; i++) {
    ellipse(
      x + (i - (order.length - 1) / 2) * gap,
      W < 740 ? 601 : 647,
      gap * 0.32,
      gap * 0.32,
      i < round ? "#9aff6b" : i === round ? "#ffe846" : "#0956619e",
    );
    c.strokeStyle = "#fff9d6";
    c.lineWidth = 2;
    c.stroke();
  }
}
function puzzle() {
  if (area === 2) {
    for (let i = 0; i < 5; i++)
      gem(
        order[i],
        W / 2 + (i - 2) * Math.min(42, W * 0.071),
        W < 1040 ? 201 : 149,
        Math.min(17, W * 0.028),
        i < round + (mode === "found") ? "#ffe537" : "#497884",
        i < round + (mode === "found") ? "#ff9211" : "#275571",
      );
  }
  if (area === 3) {
    for (const star of stars) {
      const [sx, sy] = starPosition(star);
      const r = Math.min(39, (W / (stars.length + 0.5)) * 0.41);
      c.save();
      c.shadowColor = "#ffd52a";
      c.shadowBlur = 19;
      gem(3, sx, sy, r, star.n ? "#81ffcf" : "#ffdc13", star.n ? "#159679" : "#ff9100");
      c.restore();
      if (star.n) label(star.n, sx, sy + 1, r * 0.93);
    }
  }
}
function drawChoices() {
  for (const o of choices) {
    const match = o.id === answer;
    if (!choosing() && !match) continue;
    const shake = o.wiggle > time;
    const x = o.x * W + (shake ? Math.sin(time * 34) * 8 : 0),
      y = choiceY(o);
    const r = optionRadius();
    if (mode === "eggs" || (mode === "hatch" && age < 0.58)) {
      const height = eggHeight(),
        bottom = y + height / 2;
      if (bottom > floorY - 25) shadow(x, floorY + 4, height * 0.56);
      const opening = mode === "hatch";
      egg(
        o.id,
        x,
        bottom,
        height,
        opening ? Math.sin(time * 36) * 0.14 : Math.sin(time * 3 + o.id) * 0.048,
        opening && age > 0.23,
      );
    }
    if (mode === "shapes" || mode === "count" || mode === "fruit") {
      bubble(x, y, r, time + o.x);
      if (mode === "fruit") fruitIcon(o.id, x, y, r * 0.81);
      else if (mode === "shapes") gem(o.id, x, y, r * 0.71, "#c34bfc", "#662cc0");
      else label(o.id, x, y, r * 1.28, "#fff27d");
    }
    if (mode === "give" || mode === "fed") {
      const baby = pack.find((d) => d.id === o.id);
      const s = dinoSize();
      const lift = Math.sin((baby.bounce / 0.45) * Math.PI) * 45;
      shadow(x, floorY - 28, s * 0.52);
      sprite(
        babies[o.id],
        x,
        floorY - 28 - lift,
        s,
        o.x < hero.x ? -1 : 1,
        0.04 * Math.sin(time * 4 + o.id),
      );
      if (mode === "fed") heart(x, floorY - s - lift - 52, 19);
    }
    if (choosing() && match && (attempts >= 2 || idle > 8)) {
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7 + time;
        const orbit = mode === "give" ? dinoSize() * 0.64 : r * 1.18;
        sparkle(x + Math.cos(a) * orbit, y + Math.sin(a) * orbit, 11 + Math.sin(time * 5 + i) * 6);
      }
    }
  }
}

function playfield() {
  hud();
  puzzle();
  if (area !== 1 || (mode !== "give" && mode !== "fed"))
    pack.forEach((d) => {
      const newborn = mode === "hatch" && d.id === target;
      const p = clamp((age - 0.58) / 0.6, 0, 1);
      const size = (newborn ? 160 : 117) * Math.pow(unit, 0.8) * (d.id === 2 ? 1.12 : 1);
      const lift = newborn
        ? Math.sin(p * Math.PI) * 86
        : d.hop + Math.sin((d.bounce / 0.45) * Math.PI) * 48;
      shadow(d.x * W, floorY, size * 0.54);
      sprite(babies[d.id], d.x * W, floorY - lift, size, d.dir, 0.055 * Math.sin(time * 6 + d.id));
      if (newborn) heart(d.x * W, floorY - lift - size - 25, 18);
    });
  const h = heroHeight();
  const stride = 4 * hero.step * (1 - hero.step);
  const hop = h * 0.075 * stride;
  const x = hero.x * W;
  const pose = hero.jumps ? "pulo" : hero.step ? "corrida" : "natan";
  shadow(x, floorY, h * 0.31);
  if (hero.step) {
    for (let i = 0; i < 3; i++) {
      const t = (hero.step + i / 3) % 1;
      const r = (1 - t) * h * 0.042;
      ellipse(x - hero.dir * h * (0.08 + t * 0.42), floorY - h * t * 0.11, r * 1.6, r, "#ffefb98a");
    }
  }
  sprite(
    pose,
    x,
    floorY - hero.y - hop,
    h,
    hero.dir,
    hero.dir *
      (hero.jumps
        ? -hero.vy * 0.0001
        : hero.step
          ? 0.045 * Math.sin(hero.step * TAU)
          : 0.018 * Math.sin(time * 2.3)),
  );
  drawChoices();
  if (area === 2) chest(W * 0.5, 569, Math.min(0.86, W / 720), mode === "found" && round === 4);
  if (mode === "carry" || mode === "give")
    fruitIcon(foodOrder[round], x + hero.dir * h * 0.22, floorY - hero.y - h * 0.37, h * 0.123);
}
function interact(x, y) {
  if (paused || menuOpen()) return;
  sound.unlock();
  if (mode === "title" || mode === "party") {
    const actor = intro
      .slice()
      .reverse()
      .find((b) => Math.abs(b.x - x) < b.h * 0.46 && y > b.y - b.h - 20 && y < b.y + 20);
    if (actor) {
      actor.leap = time + 0.54;
      if (actor.name === "natan") sound.jump();
      else sound.chirp(babies.indexOf(actor.name));
      burst(x, y, "heart", 5);
    } else if (mode === "title" && Math.abs(x - W / 2) < W * 0.18 && y < 450) start();
    else {
      burst(x, y, "shine", 8);
      sound.pop();
    }
    return;
  }
  if (!choosing()) return;
  if (Math.abs(y - hudY()) < 51 && Math.abs(x - W / 2) < 260) {
    hint = true;
    say(promptKey);
    idle = 0;
    return;
  }
  if (
    mode === "shapes" &&
    Math.abs(x - W * 0.5) < Math.min(74, W * 0.11) &&
    y > floorY - 80 &&
    y < floorY + 28
  ) {
    say("cave");
    burst(x, y, "shine", 10);
    tipAt = time + 1.8;
    return;
  }
  if (mode === "count") {
    const star = stars.find((star) => {
      const [sx, sy] = starPosition(star);
      return Math.hypot(x - sx, y - sy) < Math.min(52, (W / (stars.length + 0.5)) * 0.53);
    });
    if (star) {
      if (!star.n) star.n = stars.filter((s) => s.n).length + 1;
      say(star.n);
      sound.chime([440 * 2 ** (star.n / 6)]);
      burst(x, y, "shine", 5);
      idle = 0;
      return;
    }
  }
  const item = choices.find((o) => {
    const dx = Math.abs(o.x * W - x),
      dy = Math.abs(choiceY(o) - y);
    if (mode === "give") return dx < dinoSize() * 0.58 && dy < dinoSize() * 0.64;
    if (mode === "eggs") return dx < eggHeight() * 0.76 && dy < eggHeight() * 0.8;
    return Math.hypot(dx, dy) < optionRadius() * 1.38;
  });
  if (item) {
    tryChoice(item);
    return;
  }
  if (Math.abs(x - hero.x * W) < heroHeight() * 0.35 && y > floorY - heroHeight() - hero.y) {
    jump();
    confirmNearby();
    return;
  }
  const d = pack.find((d) => Math.abs(x - d.x * W) < 69 * unit && y > floorY - 140 * unit);
  if (d && mode !== "give") {
    d.bounce = 0.45;
    sound.chirp(d.id);
    say("dino" + d.id);
    burst(x, y, "heart", 3);
    return;
  }
  selected = null;
  hero.goal = x / W;
  if (y < floorY - heroHeight()) jump();
  burst(x, y, "shine", 6);
}

canvas.addEventListener("pointerdown", (e) =>
  interact((e.clientX * W) / innerWidth, (e.clientY * H) / innerHeight),
);
el("play").onclick = () => start();
el("pause").onclick = () => pause(true);
el("resume").onclick = () => pause(false);
el("home").onclick = () => {
  pause(false);
  sound.stopVoice();
  effects = [];
  area = 0;
  enter("title");
};
el("sound").onclick = () => {
  const on = sound.toggle();
  el("sound").setAttribute("aria-pressed", on);
  if (on) {
    if (choosing()) say(promptKey);
    else sound.chime([659, 880]);
  }
};
if (document.fullscreenEnabled) {
  el("full").hidden = false;
  el("full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      el("full").hidden = true;
    }
  };
  document.onfullscreenchange = () =>
    el("full").setAttribute("aria-pressed", !!document.fullscreenElement);
}
for (const id of ["left", "right", "jump"]) {
  const b = el(id);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    b.classList.add("held");
    held.set(e.pointerId, id);
    if (id === "jump") {
      jump();
      confirmNearby();
    } else {
      hero.goal = null;
      selected = null;
    }
  };
  b.onlostpointercapture = (e) => {
    held.delete(e.pointerId);
    b.classList.remove("held");
  };
  b.oncontextmenu = (e) => e.preventDefault();
}
window.addEventListener("keydown", (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const key = e.code;
  if (menuOpen()) {
    if (key === "Escape") toggleMap(false);
    return;
  }
  if (e.target.tagName === "BUTTON" && e.target.matches(":focus-visible") && key === "Enter") return;
  if (
    ![
      "KeyP",
      "Escape",
      "Space",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "KeyW",
      "KeyA",
      "KeyD",
    ].includes(key)
  )
    return;
  e.preventDefault();
  if (e.repeat) return;
  if (!paused && key === "Enter") confirmNearby();
  if (mode === "title" || mode === "party") {
    if (key === "Space" || key === "Enter") el("play").click();
  } else if (key === "KeyP" || key === "Escape") pause(!paused);
  else if (!paused) {
    if (["Space", "ArrowUp", "KeyW"].includes(key)) {
      jump();
      confirmNearby();
    } else if (key !== "Enter") {
      hero.goal = selected = null;
      held.set(key, ["ArrowRight", "KeyD"].includes(key) ? "right" : "left");
    }
  }
});
window.addEventListener("keyup", (e) => held.delete(e.code));
window.addEventListener("blur", release);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (menuOpen()) {
      sound.suspend();
      return;
    }
    if (!el("controls").hidden) pause(true);
    else sound.suspend();
  } else if (!paused) sound.unlock();
});
window.addEventListener("resize", resize);
let last = 0;
function frame(now) {
  const dt = paused || menuOpen() ? 0 : Math.min(0.045, (now - last) / 1000);
  last = now;
  if (!paused && !menuOpen()) update(dt);
  scene(time, scenery[area] || "ilha");
  if (mode === "title" || mode === "party") cover(mode === "party");
  else playfield();
  showEffects(dt);
  requestAnimationFrame(frame);
}
resize();
ready.then(() => {
  const iconScenes = [
    () => {
      egg(1, -36, 43, 88, -0.1);
      egg(2, 36, 43, 88, 0.1);
      egg(0, 0, 48, 108);
    },
    () => {
      fruitIcon(0, -42, 6, 42);
      fruitIcon(1, 33, 0, 54);
    },
    () => {
      gem(1, -35, 3, 44, "#42efff", "#3494f5");
      gem(4, 34, 6, 48, "#ff6688", "#c62769");
    },
    () => {
      gem(3, 0, 0, 55);
    },
  ];
  document.querySelectorAll("[data-area]").forEach((b, i) => {
    c.save();
    c.resetTransform();
    c.clearRect(0, 0, 200, 130);
    c.translate(100, 65);
    iconScenes[i]();
    c.restore();
    const icon = document.createElement("canvas");
    icon.width = 200;
    icon.height = 130;
    icon.getContext("2d").drawImage(canvas, 0, 0, 200, 130, 0, 0, 200, 130);
    b.prepend(icon);
    b.style.backgroundImage = "url(" + images[scenery[i]].src + ")";
    b.onclick = () => {
      el("places").hidden = true;
      start(i);
    };
  });
  translate();
  el("atlas").disabled = el("play").disabled = false;
  requestAnimationFrame(frame);
});

function toggleMap(open) {
  release();
  sound.unlock();
  el("places").hidden = !open;
  if (open) say("menu");
  else if (choosing()) say(promptKey);
  else sound.stopVoice();
}
el("language").onclick = () => {
  lang = words("en", "pt");
  sound.unlock();
  translate();
  if (choosing()) say(promptKey);
  else sound.chime([523, 784]);
};
el("atlas").onclick = () => toggleMap(true);
el("closeMap").onclick = () => toggleMap(false);
