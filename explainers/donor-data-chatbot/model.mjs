// VERIFIED_ARCHITECTURE (conceptual, no hardware):
// - Source: research/source-transcripts-2026-12-03/05-claude-understanding-privacy-and-data.md
//   (Anthropic + GivingTuesday, lesson 5). Facts used: pasted data is stored by the provider
//   under its own rules; some plans train on inputs (patterns, almost never exact copies);
//   safest plans do not train and keep data 30 days or less, or delete at once (ZDR);
//   strip personal columns the task does not need; after a slip, delete the conversation,
//   request deletion, follow the organization's protocol.
// - Data: kit/fernway_donors_export_2026-11-03.csv, 322 donor rows, 27 columns,
//   grouped below into 9 column groups. Fernway and all names in it are fictional.
// - The 365-day training plan is an example, not any named provider's policy.

export const DONOR_ROWS = 322;
export const TOTAL_COLS = 27;

// cols: number of CSV columns in each group; personal: names or contacts a donor directly.
export const FIELDS = [
  { key: "ID", cols: 1, personal: false },
  { key: "NAME", cols: 3, personal: true },
  { key: "EMAIL", cols: 1, personal: true },
  { key: "PHONE", cols: 1, personal: true },
  { key: "ADDRESS", cols: 3, personal: true },
  { key: "ZIP", cols: 1, personal: false },
  { key: "GIFTS", cols: 10, personal: false },
  { key: "PROFILE", cols: 6, personal: false },
  { key: "NOTES", cols: 1, personal: true },
];

// Column groups removed at each strip level before pasting.
const STRIPPED = [[], ["NAME", "EMAIL", "PHONE", "ADDRESS"], ["NAME", "EMAIL", "PHONE", "ADDRESS", "NOTES"]];

export const VARIANTS = {
  trains: { label: "Trains on chats · keeps 1 yr", trains: 1, retentionDays: 365 },
  private: { label: "No training · keeps 30 d", trains: 0, retentionDays: 30 },
  zdr: { label: "Zero retention", trains: 0, retentionDays: 0 },
};

function num(v, fallback, lo, hi) {
  const n = Number(v);
  return Math.max(lo, Math.min(hi, Math.round(Number.isFinite(n) ? n : fallback)));
}

export function simModel(params, variant) {
  const p = params || {};
  const v = VARIANTS[variant] || VARIANTS.trains;
  const stripLevel = num(p.stripLevel, 0, 0, 2);
  const day = num(p.day, 0, 0, 400);
  const retentionDays = num(p.retentionDays, v.retentionDays, 0, 365);
  const trains = num(p.trains, v.trains, 0, 1) === 1;

  const removed = STRIPPED[stripLevel];
  const sent = FIELDS.filter((f) => !removed.includes(f.key));
  const personalSent = sent.filter((f) => f.personal);
  const colsSent = sent.reduce((a, f) => a + f.cols, 0);
  const personalCols = personalSent.reduce((a, f) => a + f.cols, 0);

  const stored = retentionDays > 0 && day < retentionDays;
  const daysLeft = Math.max(0, retentionDays - day);

  return {
    rows: DONOR_ROWS,
    totalCols: TOTAL_COLS,
    stripLevel,
    day,
    retentionDays,
    trains,
    zdr: retentionDays === 0,
    sentKeys: sent.map((f) => f.key),
    personalKeys: personalSent.map((f) => f.key),
    personalColsByKey: Object.fromEntries(personalSent.map((f) => [f.key, f.cols])),
    colsSent,
    personalCols,
    stored,
    daysLeft,
    personalHeld: stored ? personalCols : 0,
  };
}
