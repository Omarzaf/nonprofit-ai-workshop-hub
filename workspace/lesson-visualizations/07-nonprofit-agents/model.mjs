/*
 * VERIFIED_ARCHITECTURE (conceptual topic; sources checked 2026-12-07)
 * - Six tasks and their lanes are copied from lesson 2 of the course hub (index.html, "Agent or not").
 * - Trifecta legs and the "remove one leg or require a person to approve every send" rule come from
 *   lesson 3 (index.html) and Simon Willison, "The lethal trifecta", 2025-06-16.
 * - Survey figures cited in narration: TechSoup and Tapp Network, "The State of AI in Nonprofits 2025",
 *   fielded Q2 to Q3 2024, 1,321 respondents (550 under $1M budget). 85.6% exploring or using generative AI,
 *   24.6% use AI for grant writing, 76% have no AI strategy, 80% have no AI acceptable use policy.
 * The model only counts and routes. It invents no outcome numbers.
 */

export const TASKS = [
  // Grouped by lane (lesson 2 mixes the order) so each task's line runs straight down to its lane.
  { key: "Receipt", lane: "automation", title: "Send a receipt within a minute of every online gift" },
  { key: "Attendance", lane: "automation", title: "Add up monthly attendance across five sites" },
  { key: "Funders", lane: "agent", title: "Find ten foundations that fund work like ours" },
  { key: "Digest", lane: "agent", title: "Summarize this week's newsletters for mentions of our work" },
  { key: "Rent aid", lane: "person", title: "Decide whether a family qualifies for emergency rent help" },
  { key: "Sympathy", lane: "person", title: "Reply to a donor whose spouse just passed away" },
];

export const VARIANTS = {
  drafts: { taskIndex: 0, privateData: 1, outsideText: 1, sendsOut: 0, personApproves: 1 },
  autopilot: { taskIndex: 0, privateData: 1, outsideText: 1, sendsOut: 1, personApproves: 0 },
};

export function simModel(params = {}, variant = "drafts") {
  const base = VARIANTS[variant] || VARIANTS.drafts;
  const pick = (k) => {
    const v = Number(params[k] ?? base[k]);
    return Number.isFinite(v) ? v : base[k];
  };
  const bit = (k) => (pick(k) >= 0.5 ? 1 : 0);

  const taskIndex = Math.max(0, Math.min(TASKS.length - 1, Math.round(pick("taskIndex"))));
  const privateData = bit("privateData");
  const outsideText = bit("outsideText");
  const sendsOut = bit("sendsOut");
  const personApproves = bit("personApproves");

  const active = TASKS[taskIndex];
  const laneCounts = { automation: 0, agent: 0, person: 0 };
  for (const task of TASKS) laneCounts[task.lane] += 1;
  const agentTasks = TASKS.filter((task) => task.lane === "agent").map((task) => task.key);

  const legs = privateData + outsideText + sendsOut;
  // A person approving every send breaks the exfiltration path even with all three legs present.
  const unreviewedSends = sendsOut === 1 && personApproves === 0;
  const risky = legs === 3 && unreviewedSends;
  // Lesson 3 wording: fewer than 3 legs is "lower risk", never "safe".
  const status = risky ? "Risky" : legs === 3 ? "Guarded" : "Lower risk";

  const reached = TASKS.slice(0, taskIndex + 1).filter((task) => task.lane === "agent").map((task) => task.key);
  const reviewQueue = unreviewedSends ? [] : reached;
  const sentUnreviewed = unreviewedSends ? reached : [];

  return {
    taskIndex,
    activeKey: active.key,
    activeLane: active.lane,
    activeTitle: active.title,
    laneCounts,
    agentTasks,
    privateData,
    outsideText,
    sendsOut,
    personApproves,
    legs,
    risky,
    status,
    reviewQueue,
    sentUnreviewed,
    waiting: reviewQueue.length,
  };
}
