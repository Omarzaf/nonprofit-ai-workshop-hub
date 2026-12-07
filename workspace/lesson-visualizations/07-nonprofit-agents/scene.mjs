import { createEditorialStage } from "../../../../../../.claude/skills/visualize/src/studio/engine-c.ts";

/*
 * VERIFIED_ARCHITECTURE: see model.mjs header. Layout, top to bottom:
 *   1. strip "week": the six lesson-2 tasks.
 *   2. three lane dials (automation, agent, person) with one arc per task; the active task's arc pulses.
 *   3. strip "tools" under the agent: the three trifecta legs.
 *   4. track "review" under the person: agent drafts waiting for approval; unreviewed sends slide off "sent".
 */

const W = 1120;
const H = 640;
const TASK_KEYS = ["Receipt", "Attendance", "Funders", "Digest", "Rent aid", "Sympathy"];
const TASK_LANES = ["automation", "automation", "agent", "agent", "person", "person"];
const LANES = [
  { id: "lane_automation", lane: "automation", cx: 323, value: "Fixed automation", sub: "same rule, every time" },
  { id: "lane_agent", lane: "agent", cx: 555, value: "Agent", sub: "plans, uses tools, loops" },
  { id: "lane_person", lane: "person", cx: 787, value: "Person", sub: "judgment and care" },
];
const LANE_ACCENT = { automation: "teal", agent: "cobalt", person: "gold" };
const TOOLS = [
  { id: "tool_private", key: "Private data", k: "privateData" },
  { id: "tool_outside", key: "Outside text", k: "outsideText" },
  { id: "tool_send", key: "Sends out", k: "sendsOut" },
];

const CAMERA_PRESETS = {
  hero: { x: 600, y: 290, zoom: 1.0 },
  overview: { x: 600, y: 290, zoom: 1.0 },
  // Last step: shifted and smaller so the "Now you try" card (top left) clears the task bar.
  final: { x: 470, y: 290, zoom: 0.9 },
};

export function mount(canvas, ctx = {}) {
  const stage = createEditorialStage(canvas, {
    width: W,
    height: H,
    grid: 16,
    theme: ctx.theme === "dark" ? "dark" : "light",
    cameraPresets: CAMERA_PRESETS,
    initialCamera: "overview",
  });

  function sync(sim = {}) {
    const idx = Number.isFinite(sim.taskIndex) ? sim.taskIndex : 0;
    const activeLane = TASK_LANES[idx];
    const ids = new Set(["week", "tools", "review"]);

    const itemW = 104;
    const gap = 12;
    const stripW = TASK_KEYS.length * itemW + (TASK_KEYS.length - 1) * gap;
    stage.strip("week", {
      x: Math.round((W - stripW) / 2),
      y: 110,
      eyebrow: "ONE WEEK AT A SMALL NONPROFIT",
      itemW,
      itemH: 46,
      gap,
      items: TASK_KEYS.map((key, i) => ({
        id: `task_${i}`,
        key,
        occupied: true,
        active: i === idx,
        accent: i === idx ? LANE_ACCENT[TASK_LANES[i]] : null,
      })),
    });

    for (const L of LANES) {
      ids.add(L.id);
      stage.stageNode(L.id, {
        x: L.cx - 104,
        y: 250,
        w: 208,
        h: 64,
        value: L.value,
        sublabel: L.sub,
        state: L.lane === activeLane ? "active" : "idle",
        accent: L.lane === activeLane ? LANE_ACCENT[L.lane] : null,
      });
    }

    TASK_KEYS.forEach((_, i) => {
      const id = `route_${i}`;
      ids.add(id);
      stage.arcLink(id, {
        from: `task_${i}`,
        to: `lane_${TASK_LANES[i]}`,
        active: i === idx,
        pulse: i === idx,
        accent: i === idx ? LANE_ACCENT[TASK_LANES[i]] : null,
        pulseSpeed: 0.6,
        group: "routes",
      });
    });

    const toolW = 108;
    const toolGap = 8;
    const toolsW = TOOLS.length * toolW + (TOOLS.length - 1) * toolGap;
    stage.strip("tools", {
      x: Math.round(540 - toolsW / 2),
      y: 390,
      eyebrow: "AGENT TOOLS · TRIFECTA LEGS",
      itemW: toolW,
      itemH: 42,
      gap: toolGap,
      items: TOOLS.map((tool) => ({
        id: tool.id,
        key: tool.key,
        occupied: sim[tool.k] === 1,
        active: sim[tool.k] === 1,
        dimmed: sim[tool.k] !== 1,
        accent: sim[tool.k] === 1 ? (sim.risky ? "ember" : "cobalt") : null,
      })),
    });

    const queue = Array.isArray(sim.reviewQueue) ? sim.reviewQueue : [];
    const sent = Array.isArray(sim.sentUnreviewed) ? sim.sentUnreviewed : [];
    stage.track("review", {
      x: 800,
      y: 384,
      eyebrow: "REVIEW",
      slots: 2,
      slotW: 96,
      slotH: 74,
      gap: 12,
      tiles: queue.map((key) => ({ id: `draft_${key}`, key, sublabel: "draft", state: "idle" })),
      evictedTiles: sent.map((key) => ({ id: `sent_${key}`, key, sublabel: "sent", state: "evicting", accent: "ember" })),
      evictEdge: true,
      leftTick: "",
      rightTick: "",
      evictLabel: "sent ↘",
      showLinks: false,
    });

    ids.add("drafts_pipe");
    stage.flowPipe("drafts_pipe", {
      // Leaves the bottom of the Agent panel so it never passes behind Person.
      from: [555, 316],
      to: [800, 400],
      active: activeLane === "agent",
      accent: sim.risky ? "ember" : "cobalt",
      rate: 0.7,
    });

    stage.removeMissing(ids);
  }

  return {
    engineKind: "C",
    getRegisteredIds: () => stage.getRegisteredIds(),
    getCameraPresets: () => stage.getCameraPresets(),
    setFocus: (ids, accents) => stage.setFocus(ids, accents),
    setReveal: (ids) => stage.setReveal(ids),
    setCamera: (preset, zoom) => stage.setCamera(preset || "overview", zoom),
    resetCamera: () => stage.resetCamera(),
    setTheme: (t) => stage.setTheme(t === "dark" ? "dark" : "light"),
    resize: () => stage.resize(),
    getCalloutPos: (id) => stage.projectAnchor(id),
    update(dt, sim = {}) {
      sync(sim);
      stage.render(Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0.016);
    },
  };
}

globalThis.STUDIO_SCENE = { mount };
