#!/usr/bin/env node
// Keeps the episodes of a channel different from each other. YouTube does not pay for "templated storylines" and for characters who
// repeat the same situation with the same outcome, and viewers get bored first.
//   node scripts/series.mjs draw [n]           n free combinations for the next episode
//   node scripts/series.mjs check story.json   is the "plan" of this story free?
//   node scripts/series.mjs add story.json     write a finished episode into series.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const DECK = {
  shape: { warning: "a warning is ignored", nights: "night after night, one step closer", return: "somebody comes back, and is not the same", taboo: "a rule is broken", gift: "a gift with a price", search: "looking for somebody who is missing" },
  teller: { insider: "somebody who was there, now old", ghost: "the ghost", child: "a child", record: "a log, a report, a last recording", two: "two people who tell it differently", guide: "a guide, a driver, a night guard" },
  opening: { "last-line": "the last fact of the story, first", object: "one strange object", rule: "a rule nobody may break", sound: "a sound without a source, or a few bars of a song", question: "a question from the listener", calm: "a peaceful picture with one wrong detail" },
  wants: { return: "to get something back", replace: "somebody to take its place", name: "to be remembered by name", thanks: "to repay a kindness", protect: "to protect somebody or something", unaware: "nothing: it does not know it is dead" },
  ending: { listener: "the listener is next", "dead-teller": "the teller was dead all along", innocent: "the ghost was never the danger", trace: "they get away, but one thing stays with them", disbelief: "nobody believes it, except one", loop: "the circle closes: it begins again" },
  night: { river: "insects and water", rain: "rain", wind: "wind over open land", wood: "an old house that creaks", silence: "almost silence, breath", feast: "far-off voices, drums, a feast" },
  after: { love: "love is stronger than death", debt: "debts are paid", pride: "pride kills", kindness: "kindness comes back", forget: "the dead die when they are forgotten", greed: "greed", grief: "letting go", promise: "a promise is a promise" },
};
const KEEP = { shape: 5, teller: 3, opening: 5, wants: 4, ending: 5, night: 2, after: 3 }, FILE = "series.json"; // how many episodes back a card stays used
const past = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : []);
/** what is wrong with a plan, as sentences */
export function planProblems(plan, id) {
  const out = [], eps = past().filter((e) => e.id !== id); if (!plan) return ['"plan" is missing: run "node scripts/series.mjs draw" and choose one'];
  for (const [k, cards] of Object.entries(DECK)) { const v = plan[k]; if (!cards[v]) { out.push(`plan.${k}: no "${v}". Choose from: ${Object.keys(cards).join(", ")}`); continue; } const i = eps.slice(-KEEP[k]).reverse().findIndex((e) => e.plan[k] === v); if (i >= 0) out.push(`plan.${k}: "${v}" was used ${i + 1} episode${i ? "s" : ""} ago ("${eps[eps.length - 1 - i].id}")`); }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [cmd, arg] = process.argv.slice(2), read = () => JSON.parse(readFileSync(arg, "utf8"));
  if (cmd === "draw") { for (let n = 0; n < Number(arg ?? 3); n++) { console.log(`\n${n + 1}.`); for (const [k, cards] of Object.entries(DECK)) { const used = past().slice(-KEEP[k]).map((e) => e.plan[k]), free = Object.keys(cards).filter((v) => !used.includes(v)), v = free[Math.floor(Math.random() * free.length)]; console.log(`  "${k}": "${v}"`.padEnd(28), cards[v]); } } }
  else if ((cmd === "check" || cmd === "add") && arg) { const st = read(), bad = planProblems(st.plan, st.id); bad.forEach((b) => console.log(`  FIX  ${b}`)); if (cmd === "add" && !bad.length) writeFileSync(FILE, JSON.stringify([...past().filter((e) => e.id !== st.id), { id: st.id, plan: st.plan }], null, 1) + "\n"); console.log(bad.length ? `${bad.length} to change` : cmd === "add" ? `${st.id} is in ${FILE}` : "this plan is free"); process.exit(bad.length ? 1 : 0); }
  else { console.error("usage: series.mjs draw [n] | check <story.json> | add <story.json>"); process.exit(1); }
}
