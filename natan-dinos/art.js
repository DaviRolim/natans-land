const canvas = document.querySelector("canvas");
const c = canvas.getContext("2d");
const TAU = Math.PI * 2,
  H = 720,
  floorY = 552;
let W, unit;
const images = {};
const ready = Promise.all(
  [
    "natan",
    "pulo",
    "corrida",
    "rex",
    "tri",
    "lila",
    "ilha",
    "titulo",
    "pomar",
    "gruta",
    "noite",
    "english",
  ].map((name) => {
    const image = (images[name] = new Image());
    image.src = "assets/" + name + ".webp";
    return image.decode();
  }),
);
const babies = ["rex", "tri", "lila"];
const colors = ["verde", "azul", "rosa"];
const palettes = [
  ["#f4ffac", "#a5ee37", "#53bb12", "#20882e"],
  ["#eaffff", "#4adeff", "#218ffa", "#14539f"],
  ["#ffe1e9", "#ff97c6", "#ff4c90", "#b22967"],
];
const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
function resize() {
  W = (innerWidth * H) / innerHeight;
  unit = Math.min(1, W / 825);
  const density = Math.min(2, devicePixelRatio, 2700 / innerWidth);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  c.imageSmoothingQuality = "high";
}
function ellipse(x, y, w, h, fill, a = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function shape(path, fill, stroke, size = 1) {
  const p = new Path2D(path);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = size;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
  return p;
}
function sprite(name, x, bottom, height, dir = 1, angle = 0) {
  const img = images[name],
    width = (height * img.width) / img.height;
  c.save();
  c.translate(x, bottom);
  c.rotate(angle);
  c.scale(dir, 1);
  // Exclude adjacent tails where the sprite-sheet columns overlap.
  if (name === "lila" || name === "tri") {
    const path = name === "lila" ? "M0 0H1V1H.07V.57H0Z" : "M0 0H.94V.5H1V1H0Z";
    c.save();
    c.translate(-width / 2, -height);
    c.scale(width, height);
    c.clip(new Path2D(path));
    c.drawImage(img, 0, 0, 1, 1);
    c.restore();
    c.restore();
    return;
  }
  c.drawImage(img, -width / 2, -height, width, height);
  c.restore();
}
function shadow(x, y, width) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.17);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, width);
  g.addColorStop(0, "#803b12a1");
  g.addColorStop(0.58, "#9e491370");
  g.addColorStop(1, "#a64c1200");
  ellipse(0, 0, width, width, g);
  c.restore();
}
function sparkle(x, y, r, color = "#fffde4") {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  shape("M0 -1 Q.12 -.12 .82 0 Q.12 .12 0 1 Q-.12 .12 -.82 0 Q-.12 -.12 0 -1", color);
  c.restore();
}
function scene(t, bg) {
  const w = Math.max(W, H * 1.62);
  c.drawImage(images[bg], (W - w) / 2, 0, w, H);
  if (bg === "noite") return;
  if (bg !== "pomar")
    for (let i = 0; i < 30; i++) {
      const a = Math.sin(t * 2.4 + i * 13);
      if (a > 0) sparkle(((i * 0.618) % 1) * W, 425 + ((i * 79) % 67), a * ((i % 3) + 3.5));
    }
  // Wind-blown pollen and glints across the canopy.
  for (let i = 0; i < 19; i++) {
    ellipse(
      ((i * 181 + t * (6 + (i % 9))) % (W + 16)) - 8,
      60 + ((i * 103) % 355) + Math.sin(t + i) * 12,
      2 + (i % 2),
      2 + (i % 2),
      "#fffbc4a1",
    );
  }
}
function egg(id, x, y, h, angle = 0, crack = false) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(h / 120, h / 120);
  const [light, base, edge, spot] = palettes[id];
  const g = c.createRadialGradient(-17, -90, 2, 0, -62, 68);
  g.addColorStop(0, light);
  g.addColorStop(0.49, base);
  g.addColorStop(0.85, edge);
  g.addColorStop(1, spot);
  const p = shape(
    "M0 -120 C-28 -120 -48 -75 -48 -46 C-48 16 48 16 48 -46 C48 -75 28 -120 0 -120Z",
    g,
    "#fffbea",
    5,
  );
  c.clip(p);
  for (const [dx, dy, r] of [
    [-40, -70, 11],
    [-18, -43, 14],
    [14, -85, 12],
    [36, -45, 9],
    [8, -13, 7],
    [-9, -113, 6],
  ]) {
    ellipse(dx, dy, r, r * 1.1, spot + "bf");
  }
  ellipse(-19, -92, 6, 14, "#fffdf4c4", 0.55);
  ellipse(-29, -73, 3, 4, "#fffdf4b8", 0.42);
  if (crack) shape("M-49 -60L-30 -47 -18 -65 -4 -52 8 -75 24 -57 48 -67", null, "#613717", 5);
  c.restore();
}
function apple(x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 40, r / 40);
  const g = c.createRadialGradient(-17, -9, 0, 0, 6, 37);
  g.addColorStop(0, "#ffb345");
  g.addColorStop(0.48, "#ff4822");
  g.addColorStop(0.85, "#e81c32");
  g.addColorStop(1, "#a41938");
  shape("M0 -14 C-30 -35 -45 -5 -28 24 Q-17 42 0 35 Q17 42 28 24 C45 -5 30 -35 0 -14Z", g, "#fff8de", 2);
  shape("M0 -11 Q-1 -26 -9 -34", null, "#6b3415", 5);
  shape("M0 -18 Q0 -42 30 -38 Q24 -15 0 -18Z", "#98e708", "#368a0d", 2);
  ellipse(-18, -4, 5, 9, "#fff7dada", 0.5);
  c.restore();
}
function bubble(x, y, r, t) {
  const g = c.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, "#e8ffffec");
  g.addColorStop(0.38, "#cbfcffd9");
  g.addColorStop(0.84, "#81ebffc4");
  g.addColorStop(1, "#fff1f6");
  ellipse(x, y, r, r, g);
  c.lineWidth = 3;
  c.strokeStyle = "#fffaeb";
  c.stroke();
  ellipse(x - r * 0.6, y - r * 0.6, r * 0.16, r * 0.075, "white", -0.74);
  sparkle(x + r * 0.7, y + r * 0.59, 7 + Math.cos(t * 4) * 3);
}
function label(text, x, y, size, color = "#fffbe6") {
  c.font = size + "px Lilita, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size * 0.16;
  c.strokeStyle = "#063e48";
  c.strokeText(text, x, y + size * 0.055);
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
function heart(x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 12, r / 12);
  shape("M0 10 C-27 -6 -6 -18 0 -7 C6 -18 27 -6 0 10", "#ff4262", "#fff8ce", 1.6);
  ellipse(-6, -6, 2, 1.1, "white", -0.5);
  c.restore();
}

function fruitIcon(id, x, y, r) {
  if (id === 0) return apple(x, y, r);
  c.save();
  c.translate(x, y);
  c.scale(r / 40, r / 40);
  const gradient = (hi, lo) => {
    const g = c.createLinearGradient(-16, -12, 17, 32);
    g.addColorStop(0, hi);
    g.addColorStop(1, lo);
    return g;
  };
  c.lineJoin = "round";
  if (id === 1) {
    shape("M-4 -16 Q-5 -29 6 -38", null, "#753d13", 5);
    shape("M0 -24 Q7 -41 31 -32 Q23 -13 0 -24", "#8bec27", "#2c831f", 2);
    for (const [a, b] of [
      [1, 29],
      [11, 14],
      [-11, 13],
      [22, -5],
      [0, -7],
      [-21, -8],
      [10, 7],
      [-9, 4],
      [-2, -14],
    ]) {
      const g = c.createRadialGradient(a - 4, b - 5, 1, a, b, 13);
      g.addColorStop(0, "#deacff");
      g.addColorStop(0.5, "#9d50ef");
      g.addColorStop(1, "#561699");
      ellipse(a, b, 12, 12, g);
      ellipse(a - 4, b - 5, 3, 2, "#ffffffbb", -0.6);
    }
  } else if (id === 2) {
    shape(
      "M7 -35 L15 -38 L19 -25 C57 3 13 52 -31 29 L-37 22 L-34 15 Q13 14 9 -22Z",
      gradient("#fffa61", "#ffaf05"),
      "#a9650d",
      2.2,
    );
    shape("M13 -21 Q29 28 -29 23", null, "#fff396", 4);
    shape("M8 -35L15 -38 M-34 16L-37 22", null, "#713f1f", 5);
  } else if (id === 3) {
    shape(
      "M-31 -6 C-32 -35 32 -35 31 -6 Q30 14 6 35 Q0 39 -6 35 Q-30 14 -31 -6Z",
      gradient("#ff5d39", "#cf0328"),
      "#992136",
      2,
    );
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 5 - j; i++) ellipse((i - 2 + j / 2) * 10, j * 10 - 5, 1.7, 2.6, "#ffed88");
    shape(
      "M-30 -21L-10 -24L-15 -36L0 -29L14 -38L12 -24L30 -20L11 -16L3 -9L-10 -18Z",
      "#78cb0e",
      "#276d1b",
      2,
    );
  } else if (id === 4) {
    c.rotate(-0.34);
    shape("M-38 1L0 -32L38 1A39 36 0 0 1 -38 1", "#61c919", "#1c772c", 2);
    shape("M-34 -2L0 -32L34 -2A34 31 0 0 1 -34 -2", "#fff8ca");
    shape("M-31 -4L0 -32L31 -4A31 26 0 0 1 -31 -4", "#ff4051");
    for (let i = -2; i <= 2; i++) ellipse(10 * i, 7 - i * i * 3, 2, 3.5, "#38232d", -i * 0.3);
  } else {
    shape("M0 -6L-25 -31L-7 -25L-2 -42L6 -24L24 -33L13 -10Z", "#78cc1a", "#248034", 2);
    ellipse(0, 11, 24, 28, gradient("#fff23e", "#ff9600"));
    for (let j = -1; j < 3; j++)
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.translate(12 * i + (j % 2) * 3, 5 + j * 10);
        shape("M-4 -2 L0 2L4 -2", null, "#db7b0a", 2);
        c.restore();
      }
  }
  c.restore();
}

function gem(id, x, y, r, ink = "#ffe547", dark = "#c57905") {
  c.save();
  c.translate(x, y);
  c.scale(r / 40, r / 40);
  c.lineJoin = "round";
  const g = c.createLinearGradient(0, -34, 0, 39);
  g.addColorStop(0, "#fff8ca");
  g.addColorStop(0.32, ink);
  g.addColorStop(1, dark);
  const paths = [
    "M0 -35 A35 35 0 1 0 .01 -35Z",
    "M0 -38L39 30H-39Z",
    "M-31 -31H31V31H-31Z",
    "M0 -40L12 -14L40 -12L19 8L25 36L0 22L-25 36L-19 8L-40 -12L-12 -14Z",
    "M0 35 C-88 -16 -11 -55 0 -19 C11 -55 88 -16 0 35",
  ];
  shape(paths[id], g, "#fffbd3", 3);
  c.restore();
}
function chest(x, y, s, open) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = "round";
  shadow(0, 0, 97);
  const lid = open ? -139 : -92;
  shape("M-73 -56V-6H73V-56Z", "#b35320", "#5d2514", 7);
  c.save();
  c.translate(0, lid);
  shape("M-73 33V19Q-73 -4 -50 -4H50Q73 -4 73 19V33Z", "#ac4923", "#542619", 6);
  shape("M-54 33V1M54 33V1", null, "#ffca34", 12);
  c.restore();
  if (open) for (let i = -3; i <= 3; i++) gem(3, i * 19, -61 + Math.sin(i * 5) * 10, 20);
  shape("M-74 -56H74M-74 -6H74 M-54 -55V-6M54 -55V-6", null, "#ffca34", 11);
  ellipse(0, -53, 17, 19, "#ffe660");
  ellipse(0, -55, 6, 7, "#6e360b");
  c.restore();
}
