#!/usr/bin/env node
// data/questions.json + data/questions_new.json  →  data/questions.js
//
// გაშვება (პროექტის საქაღალდიდან):  node tools/build-data.mjs
//
// JSON ფაილები რჩება მთავარ წყაროდ. questions.js ავტომატურად იქმნება,
// რომ საიტი index.html-ის ორჯერ დაწკაპებითაც (file://) მუშაობდეს.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const basePath = join(root, "data", "questions.json");
const newPath = join(root, "data", "questions_new.json");
const outPath = join(root, "data", "questions.js");

export function buildData() {
  const base = JSON.parse(readFileSync(basePath, "utf8"));
  const extra = existsSync(newPath)
    ? JSON.parse(readFileSync(newPath, "utf8"))
    : { grades: {} };

  const out = {
    version: base.version,
    title: base.title,
    grades: {},
  };

  for (const [g, grade] of Object.entries(base.grades)) {
    const added = (extra.grades && extra.grades[g] && extra.grades[g].questions) || [];
    const copy = { ...grade };
    delete copy.questions;
    copy.questions = [
      ...grade.questions.map((q) => ({ ...q, source: q.source || "quiz" })),
      ...added.map((q) => ({ ...q, source: "new" })),
    ];
    out.grades[g] = copy;
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const data = buildData();
  const header =
    "// ეს ფაილი ავტომატურად შეიქმნა: node tools/build-data.mjs\n" +
    "// ხელით ნუ შეცვლი — შეცვალე data/questions.json ან data/questions_new.json\n" +
    "// და სკრიპტი თავიდან გაუშვი.\n";
  writeFileSync(outPath, header + "window.QUIZ_DATA = " + JSON.stringify(data, null, 1) + ";\n", "utf8");
  let total = 0;
  for (const [g, grade] of Object.entries(data.grades)) {
    const quiz = grade.questions.filter((q) => q.source === "quiz").length;
    const fresh = grade.questions.length - quiz;
    total += grade.questions.length;
    console.log(`  ${g} კლასი: ${quiz} ქვიზის + ${fresh} ახალი = ${grade.questions.length}`);
  }
  console.log(`✓ data/questions.js შეიქმნა (${total} კითხვა)`);
}
