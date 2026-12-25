// Shots of story/sunday-call.json. Every line has at least one shot; `on` starts a second shot on a spoken word.
import { mix } from "../engine/mats";
import { L3, S, type Cut } from "../engine/film";
import { blend, FACES } from "../engine/person";
import { desk, dinner, eatAtTable, onPhone, porch, porchPose, porchProps, sitAtTable, TOP } from "../engine/poses";

const shots: Cut[] = [
  // hook: the quiet before the call
  { line: 0, set: "yard", look: "porch", cam: { from: [-0.75, 1.35, 4.3], to: [-0.6, 1.3, 3.7], at: [0.2, 0.98, 1.0], fov: 32 }, act: ({ t }, W) => { porch(W, "dad", { look: L3([0.3, 1.1, 4], [0.64, 0.6, 1.25], S(t, 0.8, 1.5)) }); } },
  { line: 0, on: "he", far: 1.25, set: "yard", look: "porch", cam: { from: [0.55, 1.3, 2.7], to: [0.48, 1.28, 2.45], at: [0.08, 1.14, 1.0], fov: 32, dof: 3 }, act: ({ t }, W) => { porchProps(W, false); onPhone(W, "dad", porchPose("dad", { look: L3([0.5, 1.0, 3], [0.2, 1.25, 4], S(t, 0.4, 1.2)), face: "shy" })); } },
  { line: 1, far: 1.3, set: "yard", look: "porch", cam: { from: [0.0, 1.28, 2.35], to: [0.02, 1.27, 2.2], at: [0.08, 1.2, 1.0], fov: 30, dof: 4 }, act: ({ t, open }, W) => { porchProps(W, false); onPhone(W, "dad", porchPose("dad", { look: [0.25, 1.2, 4], headTilt: 0.04 * Math.sin(t * 1.5), face: "warm", open })); } },
  // the call nobody answers
  { line: 2, set: "bedroom", look: "lamp", cam: { from: [-0.1, 1.3, -1.5], to: [0.0, 1.28, -1.46], at: [0.98, 0.98, -0.98], fov: 42 }, act: ({ t }, W) => { desk(W, "me", t, { face: "tired" }); } },
  { line: 2, on: ["i", 1], set: "bedroom", look: "lamp", cam: { from: [0.92, 1.12, -1.12], to: [0.9, 1.06, -1.14], at: [0.88, 0.745, -1.31], fov: 56 }, act: ({ t }, W) => { W.put("phone", [0.84 + 0.0015 * Math.sin(t * 90), 0.742, -1.33], 0.25).userData.on(true); desk(W, "me", t); } },
  // home
  { line: 3, set: "yard", look: "evening", cam: { from: [0.72, 1.6, 5.9], to: [0.66, 1.55, 5.5], at: [0.0, 1.02, 0.8], fov: 42 }, act: ({ t, T }, W) => {
    W.person("me", { pack: true, at: [0.5, 0, 3.5 - t * 0.5], yaw: Math.PI + 0.12, walk: T * 5.8 });
    W.person("dad", { at: [-0.25, 0.12, 0.7], yaw: 0.12, look: [0.4, 1.45, 4], face: blend(FACES.surprised, FACES.joy, S(t, 0.4, 1.2)) });
  } },
  { line: 4, set: "kitchen", look: "dinner", cam: { from: [0.3, 1.5, 1.75], to: [0.24, 1.42, 1.5], at: [0.05, 0.84, -0.35], fov: 36, dof: 1 }, act: ({ t }, W) => { dinner(W); W.put("bowlA", [-0.19, TOP, -0.2]); W.put("bowlB", [0.27, TOP, -0.2]); sitAtTable(W, "dad", "left", { look: L3([0.27, 0.65, -0.2], [0.8, 1.3, 1.2], S(t, 1.2, 1.9)) }); } },
  { line: 5, far: 1.75, set: "kitchen", look: "dinner", cam: { from: [0.24, 1.18, 0.35], to: [0.2, 1.17, 0.26], at: [-0.18, 1.06, -0.5], fov: 31, dof: 4 }, act: ({ t, open }, W) => { dinner(W); sitAtTable(W, "dad", "left", { yaw: 0.35, look: L3([0.2, 0.8, 0.0], [0.4, 1.3, -0.1], S(t, 0, 0.5)), face: "shy", open }); } },
  { line: 6, set: "kitchen", look: "dinner", cam: ({ t }) => { const k = S(t, 0, 7); return { from: [0.08, mix(1.3, 1.42, k), mix(1.85, 2.9, k)], at: [0.06, 0.92, -0.42], fov: 35, dof: 1.5 }; }, act: ({ t }, W) => {
    dinner(W, 2); eatAtTable(W, "dad", "left", "bowlB", t - 0.8, { pace: 1.7, look: L3([0, 0.75, 0.1], [0.32, 1.25, -0.45], S(t, 2.4, 3)), face: "warm" });
    eatAtTable(W, "me", "right", "bowlA", t - 0.5, { pace: 2.3, look: [0.2, 0.75, 0.1], face: blend(FACES.calm, FACES.warm, S(t, 1, 2)) });
  } },
];
export default shots;
