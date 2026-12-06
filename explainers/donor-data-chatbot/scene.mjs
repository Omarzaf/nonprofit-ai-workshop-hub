import { createEditorialStage } from "../../../../../.claude/skills/visualize/src/studio/engine-c.ts";

// VERIFIED_ARCHITECTURE: see model.mjs header (lesson 5 transcript + kit donor export, 322 x 27).
// Layout, top to bottom: the export's 9 column groups -> provider servers -> two outlets:
// a rail of personal columns the provider holds (slides off when retention ends) and model training.

const W = 1120;
const H = 640;
const KEYS = ["ID", "NAME", "EMAIL", "PHONE", "ADDRESS", "ZIP", "GIFTS", "PROFILE", "NOTES"];
const PERSONAL = ["NAME", "EMAIL", "PHONE", "ADDRESS", "NOTES"];

const CAMERA_PRESETS = {
  hero: { x: 560, y: 300, zoom: 1.0 },
  overview: { x: 560, y: 300, zoom: 1.0 },
  export_focus: { x: 560, y: 210, zoom: 1.08 },
  servers_focus: { x: 560, y: 250, zoom: 1.04 },
  storage_focus: { x: 520, y: 360, zoom: 1.04 },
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
    const sent = new Set(sim.sentKeys || KEYS);
    const personal = (sim.personalKeys || []).filter((k) => PERSONAL.includes(k));
    const colsBy = sim.personalColsByKey || {};
    const trains = Boolean(sim.trains);
    const stored = Boolean(sim.stored);

    const itemW = 86;
    const gap = 10;
    const stripW = KEYS.length * itemW + (KEYS.length - 1) * gap;
    stage.strip("export", {
      x: Math.round((W - stripW) / 2),
      y: 112,
      eyebrow: `DONOR EXPORT · ${sim.rows ?? 322} ROWS`,
      items: KEYS.map((k) => ({
        id: `field_${k}`,
        key: k,
        occupied: sent.has(k),
        active: sent.has(k) && PERSONAL.includes(k),
        dimmed: !sent.has(k),
        accent: PERSONAL.includes(k) ? "ember" : null,
      })),
      itemW,
      itemH: 46,
      gap,
      group: "export",
    });

    stage.stageNode("servers", {
      x: 460, y: 246, w: 200, h: 64,
      value: "Chatbot servers",
      sublabel: "provider's cloud",
      state: "active",
      accent: "cobalt",
      group: "servers",
    });

    stage.flowPipe("pipe_in", { from: "export", to: "servers", active: true, accent: "cobalt", label: "paste", group: "pipe_in" });

    const tile = (k, state, accent) => ({ id: `held_${k}`, key: k, sublabel: `${colsBy[k] ?? 1} col`, state, accent });
    stage.track("held", {
      x: 96,
      y: 420,
      eyebrow: "PERSONAL COLUMNS THE PROVIDER HOLDS",
      slots: 5,
      tiles: stored ? personal.map((k) => tile(k, "active", "ember")) : [],
      evictedTiles: stored ? [] : personal.map((k) => tile(k, "evicting", "teal")),
      slotW: 96,
      slotH: 72,
      gap: 14,
      evictEdge: true,
      leftTick: "|← stored",
      rightTick: "",
      evictLabel: "deleted ↘",
      showLinks: false,
      group: "held",
    });
    stage.flowPipe("pipe_store", { from: "servers", to: "held", active: stored && personal.length > 0, accent: "ember", label: "kept", group: "pipe_store" });

    stage.stageNode("training", {
      x: 820, y: 428, w: 196, h: 64,
      value: "Model training",
      sublabel: trains ? "learns patterns" : "off on this plan",
      state: trains ? "active" : "muted",
      accent: "gold",
      group: "training",
    });
    stage.flowPipe("pipe_train", { from: "servers", to: "training", active: trains, accent: "gold", label: trains ? "trains" : "", laneOffset: 0, group: "pipe_train" });

    stage.removeMissing(new Set(["export", "servers", "pipe_in", "held", "pipe_store", "training", "pipe_train"]));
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
