import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const file = resolve(process.cwd(), "quality/scorecard.json");
const scorecard = JSON.parse(readFileSync(file, "utf8"));
const expected = { chat: 7, research: 6, code: 6, documents: 6 };
if (!Array.isArray(scorecard.tasks) || scorecard.tasks.length !== 25) {
  throw new Error("The quality scorecard must contain exactly 25 tasks.");
}
const ids = new Set();
const counts = Object.fromEntries(Object.keys(expected).map(category => [category, 0]));
for (const task of scorecard.tasks) {
  if (!task.id || ids.has(task.id)) throw new Error("Missing or duplicate scorecard task id: " + task.id);
  ids.add(task.id);
  if (!(task.category in counts)) throw new Error("Unknown scorecard category: " + task.category);
  counts[task.category]++;
  if (!task.title?.trim() || !task.prompt?.trim()) throw new Error("Task title and prompt are required: " + task.id);
  if (!Array.isArray(task.acceptanceChecks) || task.acceptanceChecks.length < 2) {
    throw new Error("At least two acceptance checks are required: " + task.id);
  }
}
for (const [category, count] of Object.entries(expected)) {
  if (counts[category] !== count) throw new Error(category + " must contain " + count + " tasks; found " + counts[category]);
}
console.log("Scorecard valid: 25 tasks across chat, research, code and documents. No live provider calls made.");
