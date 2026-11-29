#!/usr/bin/env node
// NEW_QUESTIONS_REVIEW.md-ის შექმნა data/questions_new.json-იდან.
// გაშვება:  node tools/make-review.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = JSON.parse(readFileSync(join(root, "data/questions.json"), "utf8"));
const extra = JSON.parse(readFileSync(join(root, "data/questions_new.json"), "utf8"));
const L = ["A", "B", "C", "D"];
const ROMAN = { 8: "VIII", 9: "IX", 10: "X" };

let md = "# ახალი კითხვები — მასწავლებლისთვის შესამოწმებლად\n\n";
md += "ეს ფაილი ავტომატურად შეიქმნა `data/questions_new.json`-იდან (`node tools/make-review.mjs`).\n";
md += "კითხვები ვარჯიშსა და საცდელ ტესტში ქვიზის კითხვებთან ერთად გამოიყენება. ✅ — სწორი პასუხი.\n\n";
md += "- ვარჯიშსა და ტესტში პასუხების თანმიმდევრობა ირევა; „რიგი ფიქსირებულია“ ნიშნავს, რომ რიცხვები ზრდადობითაა და არ აირევა.\n";
md += "- „რიცხვითი“ კითხვა მხოლოდ ვარჯიშშია: მოსწავლე რიცხვს წერს.\n";
md += "- კითხვის შესაცვლელად შეცვალე `data/questions_new.json` და გაუშვი `node tools/build-data.mjs`.\n\n";

let total = 0;
for (const [g, grade] of Object.entries(base.grades)) {
  const qs = (extra.grades[g] && extra.grades[g].questions) || [];
  total += qs.length;
  md += `## ${ROMAN[g]} კლასი (${qs.length} კითხვა)\n\n`;
  for (const lesson of grade.lessons) {
    const list = qs.filter((q) => q.lesson === lesson.id);
    if (!list.length) continue;
    md += `### ${lesson.id} ${lesson.title}\n\n`;
    for (const q of list) {
      const isNum = q.type === "number";
      md += `**${q.id}**${isNum ? " · რიცხვითი" : ""}${q.keep_order ? " · რიგი ფიქსირებულია" : ""}${q.image ? " · სურათი: `" + q.image.replace("assets/images/", "") + "`" : ""}\n\n`;
      md += `${q.stem}\n\n`;
      if (q.code) md += "```cpp\n" + q.code + "\n```\n\n";
      if (q.stem_after) md += `${q.stem_after}\n\n`;
      if (isNum) {
        md += `- ✅ პასუხი: **${q.answer}${q.unit ? " " + q.unit : ""}**${q.tolerance ? ` (დასაშვები ცდომილება ±${q.tolerance})` : ""}\n`;
      } else {
        q.options.forEach((o, i) => {
          md += `- ${L[i]}) ${o}${i === q.answer ? " ✅" : ""}\n`;
        });
      }
      md += `\n*ახსნა:* ${q.explanation}\n\n---\n\n`;
    }
  }
}
md += `სულ: ${total} ახალი კითხვა.\n`;
writeFileSync(join(root, "NEW_QUESTIONS_REVIEW.md"), md, "utf8");
console.log(`✓ NEW_QUESTIONS_REVIEW.md შეიქმნა (${total} კითხვა)`);
