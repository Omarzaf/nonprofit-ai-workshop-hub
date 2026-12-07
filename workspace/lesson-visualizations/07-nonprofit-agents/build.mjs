#!/usr/bin/env node
// Standalone HTML Studio builder for "nonprofit-agents" (2D Tactile Conceptual Studio).
//
//   node build.mjs [--out <page.html>]
//
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { studioPage } from "../../../../../../.claude/skills/visualize/src/studio/director.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = "/Users/omar/.claude/skills/visualize";
const { buildSync } = createRequire(new URL("../../../../../../.claude/skills/visualize/package.json", import.meta.url))("esbuild");

const outArg = process.argv.indexOf("--out");
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(HERE, "dist", "nonprofit-agents.html");

// Automatically embed offline Kokoro narration when voice.json exists beside build.mjs
const voicePath = join(HERE, "voice.json");
const VOICE = existsSync(voicePath) ? JSON.parse(readFileSync(voicePath, "utf8")) : null;

const modelSrc = readFileSync(join(HERE, "model.mjs"), "utf8");

const bundleRes = buildSync({
  entryPoints: [join(HERE, "scene.mjs")],
  bundle: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  nodePaths: [join(REPO_ROOT, "node_modules")],
});
const engineBundle = bundleRes.outputFiles[0].text;

import { VARIANTS } from "./model.mjs";

const STEPS = [
  {
    step: 0,
    tab: "One week",
    title: "Six tasks, three lanes",
    narration:
      "Here is one week of work at a small nonprofit. In 2024, TechSoup and Tapp Network surveyed 1,321 nonprofit professionals, and 85.6 percent were exploring or working with generative AI tools. The useful question is which tasks need an agent at all. Each of these six tasks goes to one of three lanes.",
    focus: null,
    reveal: null,
    camera: { preset: "overview", zoom: 1.0 },
    sim: { taskIndex: 0 },
    callouts: [{ target: "week_top", label: "6 tasks from lesson 2", place: "top" }],
    tryOut: null,
  },
  {
    step: 1,
    tab: "Automation",
    title: "Fixed rules need no agent",
    narration:
      "A gift receipt and a monthly attendance total follow a fixed rule. A payment tool, a CRM or a spreadsheet formula does them instantly, the same way every time. An agent would add cost and room for error.",
    focus: ["week", "lane_automation", "route_0", "route_1"],
    accents: { lane_automation: "teal", route_0: "teal", route_1: "teal" },
    reveal: null,
    camera: { preset: "overview", zoom: 1.0 },
    sim: { taskIndex: 0 },
    callouts: [{ target: "task_0_top", label: "Same input, same output", place: "top" }],
    tryOut: null,
  },
  {
    step: 2,
    tab: "Agent",
    title: "Open-ended work suits an agent",
    narration:
      "Finding ten foundations that fund work like yours is open-ended. An agent plans its own steps, searches a funder database such as Candid, reads the results and repeats until it has a shortlist. In the survey, 24.6 percent of nonprofits already used AI for grant writing. A person still checks the shortlist before anyone acts on it.",
    focus: ["week", "lane_agent", "route_2", "route_3", "drafts_pipe", "review"],
    accents: { lane_agent: "cobalt", route_2: "cobalt", route_3: "cobalt" },
    reveal: null,
    camera: { preset: "overview", zoom: 1.0 },
    sim: { taskIndex: 2 },
    callouts: [{ target: "task_2_top", label: "Shortlist goes to review", place: "top" }],
    tryOut: null,
  },
  {
    step: 3,
    tab: "Person",
    title: "Judgment and care stay human",
    narration:
      "Deciding whether a family gets emergency rent help, and writing to a donor whose spouse has died, stay with people. AI can help draft the written eligibility rules or handle logistics. It does not make the call, and it does not write the condolence.",
    focus: ["week", "lane_person", "route_4", "route_5"],
    accents: { lane_person: "gold", route_4: "gold", route_5: "gold" },
    reveal: null,
    camera: { preset: "overview", zoom: 1.0 },
    sim: { taskIndex: 4 },
    callouts: [{ target: "task_4_top", label: "AI drafts rules, never decides", place: "top" }],
    tryOut: null,
  },
  {
    step: 4,
    tab: "Trifecta",
    title: "Three legs that make an agent unsafe",
    narration:
      "The newsletter digest shows the risk. The agent reads outside text, and it can see your donor records. Those are two legs of the lethal trifecta. The third leg is the power to send anything out. With all three, a hidden instruction in an email or web page can make the agent leak your data.",
    focus: ["tools", "lane_agent", "route_3"],
    accents: { tools: "ember", lane_agent: "cobalt", route_3: "cobalt" },
    reveal: null,
    camera: { preset: "overview", zoom: 1.0 },
    sim: { taskIndex: 3 },
    callouts: [],
    tryOut: null,
  },
  {
    step: 5,
    tab: "Review gate",
    title: "A person approves every send",
    narration:
      "This page starts in Drafts only. The agent cannot send, so both drafts wait for a person. Switch to Autopilot and the drafts leave unreviewed. Then open Tune and turn on Person approves. All three legs remain, but nothing leaves until a person approves it, after checking its links and attachments. In the same survey, 80 percent of nonprofits had no AI acceptable use policy. Your policy can start with this one rule.",
    focus: ["tools", "review", "drafts_pipe", "lane_agent"],
    accents: { review: "teal", drafts_pipe: "cobalt" },
    reveal: null,
    camera: { preset: "final", zoom: 0.9 },
    sim: { taskIndex: 3 },
    callouts: [],
    tryOut: {
      prompt: "Switch to Autopilot below, then open Tune and set Person approves to 1.",
      checkSrc: "(s, p, v) => v === 'autopilot' && s.sendsOut === 1 && s.personApproves === 1 && s.legs === 3",
      successText: "Verified. All three legs remain, but both drafts wait for a person, so the status reads Guarded.",
    },
  },
];

const html = studioPage({
  title: "AI agents at a small nonprofit",
  about: "Which tasks need an agent, and when one is risky",
  hint: "",
  sceneId: "nonprofit-agents",
  themeDefault: "light",
  variants: [
    { name: "drafts", label: "Drafts only", defaults: VARIANTS.drafts },
    { name: "autopilot", label: "Autopilot", defaults: VARIANTS.autopilot },
  ],
  controls: [
    { id: "taskIndex", label: "Task (0 to 5)", min: 0, max: 5, step: 1 },
    { id: "privateData", label: "Reads private data", min: 0, max: 1, step: 1 },
    { id: "outsideText", label: "Reads outside text", min: 0, max: 1, step: 1 },
    { id: "sendsOut", label: "Can send out", min: 0, max: 1, step: 1 },
    { id: "personApproves", label: "Person approves", min: 0, max: 1, step: 1 },
  ],
  telemetry: [
    { id: "activeLane", label: "Lane", formatSrc: "(s) => s.activeLane" },
    { id: "legs", label: "Agent legs", formatSrc: "(s) => `${s.legs}/3`" },
    { id: "status", label: "Status", formatSrc: "(s) => s.status" },
    { id: "waiting", label: "Waiting", formatSrc: "(s) => String(s.waiting)" },
  ],
  steps: STEPS,
  voice: VOICE,
  modelSrc,
  engineBundle,
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log(`Built ${out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
