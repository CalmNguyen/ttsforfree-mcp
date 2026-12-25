#!/usr/bin/env node
// One picture per shot, to check framing before a render:   node scripts/look.mjs <id> [shot ...]   -> out/look/<id>/NN.jpg
// For every shot it saves the first frame (a) and the middle (b). Needs no voice.
import { bundle } from "@remotion/bundler";
import { getCompositions, openBrowser, renderStill } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";
const [id, ...only] = process.argv.slice(2); if (!id) { console.error("usage: look.mjs <id> [shot ...]"); process.exit(1); }
const out = `out/look/${id}`; mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") }), chromiumOptions = { gl: process.platform === "linux" ? "swangle" : "angle" }, browser = await openBrowser("chrome", { chromiumOptions }), composition = (await getCompositions(serveUrl, { puppeteerInstance: browser, logLevel: "error" })).find((c) => c.id === `${id}-draft`);
if (!composition) throw new Error(`no data/${id}.json: run scripts/audio.mjs first`);
let shots = null; const onBrowserLog = (l) => { const m = l.text.match(/^SHOTS (.*)/); if (m) shots = JSON.parse(m[1]); else if (l.type === "error") console.error(l.text); };
const still = (frame, output) => renderStill({ serveUrl, composition, frame, output, imageFormat: "jpeg", jpegQuality: 88, scale: 0.5, puppeteerInstance: browser, logLevel: "error", onBrowserLog, inputProps: { ...composition.props, bare: false }, timeoutInMilliseconds: 180000 });
await still(0, `${out}/00a.jpg`); // the first picture also reports where each shot starts
 if (!shots) throw new Error("the film did not report its shots");
for (const [i, s] of shots.entries()) { if (only.length && !only.includes(String(i))) continue; const e = shots[i + 1] ?? composition.durationInFrames; const n = String(i).padStart(2, "0"); await still(s, `${out}/${n}a.jpg`); await still(Math.floor((s + e) / 2), `${out}/${n}b.jpg`); console.log(`shot ${i}: frames ${s}-${e - 1}`); }
await still(composition.durationInFrames - 30, `${out}/end.jpg`);
process.exit(0);
