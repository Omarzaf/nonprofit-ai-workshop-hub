import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FIELDS, TOTAL_COLS, DONOR_ROWS, simModel } from "./model.mjs";

test("column groups match the kit export header", () => {
  const csv = readFileSync(new URL("../../kit/fernway_donors_export_2026-11-03.csv", import.meta.url), "utf8");
  const lines = csv.trim().split("\n");
  assert.equal(lines[0].split(",").length, TOTAL_COLS);
  assert.equal(lines.length - 1, DONOR_ROWS);
  assert.equal(FIELDS.reduce((a, f) => a + f.cols, 0), TOTAL_COLS);
});

test("raw paste sends 27 columns, 9 personal", () => {
  const s = simModel({}, "trains");
  assert.equal(s.colsSent, 27);
  assert.equal(s.personalCols, 9);
  assert.equal(s.trains, true);
  assert.equal(s.retentionDays, 365);
});

test("strip levels drop contacts, then notes", () => {
  assert.equal(simModel({ stripLevel: 1 }, "trains").personalCols, 1);
  const s2 = simModel({ stripLevel: 2 }, "trains");
  assert.equal(s2.colsSent, 18);
  assert.equal(s2.personalCols, 0);
  assert.deepEqual(s2.sentKeys, ["ID", "ZIP", "GIFTS", "PROFILE"]);
});

test("retention window controls storage", () => {
  assert.equal(simModel({ day: 29 }, "private").stored, true);
  assert.equal(simModel({ day: 30 }, "private").stored, false);
  assert.equal(simModel({ day: 31 }, "private").personalHeld, 0);
  assert.equal(simModel({ day: 0 }, "zdr").stored, false);
  assert.equal(simModel({ day: 0 }, "zdr").zdr, true);
  assert.equal(simModel({ day: 200 }, "trains").daysLeft, 165);
});

test("try-out target is reachable and clamps hold", () => {
  const s = simModel({ stripLevel: 2 }, "private");
  assert.ok(!s.trains && s.retentionDays <= 30 && s.personalCols === 0);
  const wild = simModel({ stripLevel: 9, day: -5, retentionDays: "x", trains: NaN }, "nope");
  assert.equal(wild.stripLevel, 2);
  assert.equal(wild.day, 0);
  assert.equal(wild.retentionDays, 365);
  for (const v of Object.values(wild)) assert.notEqual(v, undefined);
});
