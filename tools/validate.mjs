#!/usr/bin/env node
// მონაცემების შემოწმება.  გაშვება:  node tools/validate.mjs
// ამოწმებს: ID-ების უნიკალურობას, answer-ის ინდექსს, გაკვეთილებს, სურათებს,
// keep_order-იანი რიცხვების დალაგებას, ახსნებს, ქვიზის კითხვების ხელშეუხებლობას
// და იმას, რომ data/questions.js განახლებულია.

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";
import { buildData } from "./build-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const base = JSON.parse(readFileSync(join(root, "data/questions.json"), "utf8"));
const extra = JSON.parse(readFileSync(join(root, "data/questions_new.json"), "utf8"));

// questions.js — ვკითხულობთ ისე, როგორც ბრაუზერი
const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(root, "data/questions.js"), "utf8"), ctx);
const built = ctx.window.QUIZ_DATA;
if (!built) err("data/questions.js-ში window.QUIZ_DATA ვერ მოიძებნა");

const fresh = buildData();
if (JSON.stringify(fresh) !== JSON.stringify(built)) {
  err("data/questions.js მოძველებულია — გაუშვი: node tools/build-data.mjs");
}

const lessonIds = new Set();
const lessonsByGrade = {};
for (const [g, grade] of Object.entries(base.grades)) {
  lessonsByGrade[g] = grade.lessons.map((l) => l.id);
  grade.lessons.forEach((l) => lessonIds.add(l.id));
}

const ids = new Map();
const nums = (s) => (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
function lexLE(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] < b[i]) return true;
    if (a[i] > b[i]) return false;
  }
  return a.length <= b.length;
}

function checkQuestion(q, g, where) {
  const tag = `${where} ${q.id || "(უ/ID)"}`;
  if (!q.id) err(`${tag}: ID აკლია`);
  else if (ids.has(q.id)) err(`${tag}: ID მეორდება (${ids.get(q.id)})`);
  else ids.set(q.id, where);

  if (!lessonIds.has(q.lesson)) err(`${tag}: გაკვეთილი „${q.lesson}“ არ არსებობს`);
  else if (!lessonsByGrade[g].includes(q.lesson)) err(`${tag}: გაკვეთილი ${q.lesson} ${g} კლასს არ ეკუთვნის`);
  if (!q.stem || !String(q.stem).trim()) err(`${tag}: ტექსტი (stem) აკლია`);
  if (!q.explanation || !String(q.explanation).trim()) err(`${tag}: ახსნა აკლია`);
  if (q.image && !existsSync(join(root, q.image))) err(`${tag}: სურათი ვერ მოიძებნა: ${q.image}`);
  if ((String(q.stem) + (q.stem_after || "")).split("`").length % 2 === 0) warn(`${tag}: \` ნიშნები წყვილად არ არის`);

  const type = q.type || "mc";
  if (type === "mc") {
    if (!Array.isArray(q.options) || q.options.length !== 4) err(`${tag}: ზუსტად 4 პასუხი უნდა იყოს`);
    else {
      if (new Set(q.options.map((o) => String(o).trim())).size !== 4) err(`${tag}: პასუხები მეორდება`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) err(`${tag}: answer არასწორ ინდექსზე მიუთითებს (${q.answer})`);
      if (q.keep_order) {
        const arr = q.options.map(nums);
        if (arr.every((a) => a.length)) {
          for (let i = 1; i < arr.length; i++) {
            if (!lexLE(arr[i - 1], arr[i])) { err(`${tag}: keep_order — რიცხვები დალაგებული არ არის`); break; }
          }
        } else warn(`${tag}: keep_order, მაგრამ ყველა პასუხში რიცხვი არ არის`);
      }
      const bad = q.options.find((o) => /ყველა ზემოთ|არცერთი ზემოთ|ყველა პასუხი/.test(o));
      if (bad && q.source === "new") err(`${tag}: აკრძალული პასუხი „${bad}“`);
    }
  } else if (type === "number") {
    if (typeof q.answer !== "number") err(`${tag}: number კითხვას რიცხვითი answer სჭირდება`);
    if (q.tolerance !== undefined && (typeof q.tolerance !== "number" || q.tolerance < 0)) err(`${tag}: tolerance არასწორია`);
    if (q.unit === undefined) warn(`${tag}: unit არ არის მითითებული`);
  } else err(`${tag}: უცნობი type „${type}“`);
}

// 1) ქვიზის კითხვები
for (const [g, grade] of Object.entries(base.grades)) {
  for (const q of grade.questions) {
    if (q.source !== "quiz") err(`questions.json ${q.id}: source უნდა იყოს "quiz"`);
    checkQuestion(q, g, "quiz");
  }
}
// 2) ახალი კითხვები
const newPerLesson = {};
const stats = {};
for (const [g, grade] of Object.entries(extra.grades || {})) {
  if (!base.grades[g]) { err(`questions_new.json: კლასი ${g} არ არსებობს`); continue; }
  stats[g] = { mc: 0, number: 0, pos: [0, 0, 0, 0], longest: 0 };
  for (const q of grade.questions) {
    if (q.source !== "new") err(`new ${q.id}: source უნდა იყოს "new"`);
    if (!new RegExp("^N" + g + "-\\d{2,}$").test(q.id)) err(`new ${q.id}: ID ფორმატი უნდა იყოს N${g}-01`);
    checkQuestion(q, g, "new");
    newPerLesson[q.lesson] = (newPerLesson[q.lesson] || 0) + ((q.type || "mc") === "mc" ? 1 : 0);
    if ((q.type || "mc") === "mc" && Array.isArray(q.options)) {
      stats[g].mc++;
      stats[g].pos[q.answer]++;
      const lens = q.options.map((o) => String(o).length);
      const max = Math.max(...lens);
      if (lens[q.answer] === max && lens.filter((l) => l === max).length === 1) stats[g].longest++;
    } else stats[g].number++;
  }
}
for (const id of lessonIds) {
  if ((newPerLesson[id] || 0) < 4) err(`გაკვეთილს ${id} 4-ზე ნაკლები ახალი (ოთხპასუხიანი) კითხვა აქვს: ${newPerLesson[id] || 0}`);
}

// 3) ქვიზის კითხვები questions.js-ში ზუსტად ემთხვევა questions.json-ს
if (built) {
  for (const [g, grade] of Object.entries(base.grades)) {
    const inBuilt = (built.grades[g]?.questions || []).filter((q) => q.source === "quiz");
    if (inBuilt.length !== grade.questions.length) err(`${g} კლასი: questions.js-ში ქვიზის კითხვების რაოდენობა განსხვავდება`);
    grade.questions.forEach((q, i) => {
      if (JSON.stringify(q) !== JSON.stringify(inBuilt[i])) err(`${q.id}: questions.js-ში ქვიზის კითხვა შეცვლილია`);
    });
  }
}

// 4) დუბლიკატი ტექსტები
const seenStem = new Map();
for (const [g] of Object.entries(base.grades)) {
  const all = [...base.grades[g].questions, ...((extra.grades[g] || {}).questions || [])];
  for (const q of all) {
    const key = g + "|" + q.stem + "|" + (q.code || "") + "|" + (q.stem_after || "") + "|" + (q.image || "");
    if (seenStem.has(key)) err(`${q.id}: იგივე კითხვაა, რაც ${seenStem.get(key)}`);
    else seenStem.set(key, q.id);
  }
}

// ანგარიში
console.log("კითხვები:");
for (const [g, grade] of Object.entries(base.grades)) {
  const s = stats[g] || { mc: 0, number: 0, pos: [0, 0, 0, 0], longest: 0 };
  console.log(`  ${g} კლასი: ქვიზის ${grade.questions.length}, ახალი ${s.mc} ოთხპასუხიანი + ${s.number} რიცხვითი`);
  if (s.mc) {
    console.log(`     სწორი პასუხის პოზიცია A/B/C/D: ${s.pos.join(" / ")};  სწორი ყველაზე გრძელია: ${s.longest}/${s.mc} (${Math.round((s.longest / s.mc) * 100)}%)`);
    if (s.longest / s.mc > 0.4) warn(`${g} კლასი: სწორი პასუხი ხშირად ყველაზე გრძელია`);
  }
}
if (warnings.length) { console.log("\nგაფრთხილებები:"); warnings.forEach((w) => console.log("  ⚠ " + w)); }
if (errors.length) {
  console.log("\nშეცდომები:");
  errors.forEach((e) => console.log("  ✗ " + e));
  console.log(`\n✗ ვალიდაცია ვერ გაიარა (${errors.length} შეცდომა)`);
  process.exit(1);
}
console.log("\n✓ ყველა შემოწმება წარმატებით გაიარა");
