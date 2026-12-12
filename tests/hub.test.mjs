import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hubPath = resolve(rootDir, "index.html");

const projects = [
  {
    title: "Natan e a Ilha dos Dinos",
    url: "./natan-dinos/index.html"
  },
  {
    title: "Frutas dos Lemures",
    url: "https://davirolim.github.io/frutas-dos-lemures/"
  },
  {
    title: "Safari de Sons",
    url: "https://davirolim.github.io/safari-de-sons/"
  },
  {
    title: "Conta os Bichinhos",
    url: "https://davirolim.github.io/conta-os-bichinhos/"
  },
  {
    title: "Cade o Nariz do Natan?",
    url: "https://davirolim.github.io/natan-body-parts/"
  },
  {
    title: "Natan e a Escova da Floresta",
    url: "https://davirolim.github.io/natan-escova-floresta/"
  },
  {
    title: "Natan vs Golias",
    url: "https://davirolim.github.io/natan-vs-goliath/"
  }
];

test("Natan's Land hub lists every project with live links", () => {
  const html = readFileSync(hubPath, "utf8");

  assert.match(html, /<title>\s*Natan's Land\s*<\/title>/);
  assert.match(html, /<h1[^>]*>\s*Natan's Land\s*<\/h1>/);
  assert.ok(html.includes(`${projects.length} places open`));

  for (const project of projects) {
    assert.ok(html.includes(project.title), `${project.title} should be visible`);
    assert.ok(html.includes(`href="${project.url}"`), `${project.title} should have a launch link`);
    if (project.url.startsWith("./")) {
      const game = readFileSync(resolve(rootDir, project.url), "utf8");
      assert.ok(game.includes(`<title>${project.title}</title>`));
      for (const [, file] of game.matchAll(/(?:src|href)="([^"]+)"/g)) {
        assert.ok(existsSync(resolve(rootDir, dirname(project.url), file)), `${file} should exist`);
      }
    }
  }
});

test("local card artwork referenced by the hub exists", () => {
  const html = readFileSync(hubPath, "utf8");
  const sourceMatches = [...html.matchAll(/src="\.\/([^"]+)"/g)].map((match) => match[1]);

  assert.ok(sourceMatches.length >= projects.length, "expected at least one image per project");

  for (const source of sourceMatches) {
    assert.ok(existsSync(resolve(rootDir, source)), `${source} should exist`);
  }
});

test("Natan is the central hero character", () => {
  const html = readFileSync(hubPath, "utf8");
  const heroMatch = html.match(/<img class="guide" src="\.\/([^"]+)" alt="" \/>/);

  assert.ok(heroMatch, "expected a central hero guide image");
  assert.equal(heroMatch[1], "safari-de-sons/assets/images/natan-jungle.png");
});

test("Dino Island bundles both languages for every fruit and dinosaur pairing", () => {
  const gameDir = resolve(rootDir, "natan-dinos");
  const voice = readFileSync(resolve(gameDir, "voice.js"), "utf8");
  const clips = JSON.parse(voice.slice(voice.indexOf("{"), voice.lastIndexOf("}") + 1));
  const prompts = ["win", "count", "listen", "menu", "cave", "nice"];
  for (let i = 0; i < 3; i++) {
    prompts.push("egg" + i, "color" + i, "dino" + i, "give" + i);
    for (let j = 0; j < 6; j++) prompts.push("pick" + j + i);
  }
  for (let i = 0; i < 6; i++) prompts.push("food" + i);
  for (let i = 0; i < 5; i++) prompts.push("find" + i, "shape" + i, String(i + 1));
  for (const lang of ["pt", "en"]) {
    for (const key of prompts) {
      const id = lang + "-" + key;
      assert.ok(Buffer.from(clips[id] ?? "", "base64").length > 1000, id + " should contain audio");
    }
  }
});
