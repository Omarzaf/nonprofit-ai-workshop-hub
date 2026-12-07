import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TASKS, VARIANTS, simModel } from "./model.mjs";

describe("nonprofit-agents model", () => {
  it("sorts the six course tasks two per lane, matching lesson 2", () => {
    const s = simModel({}, "drafts");
    assert.equal(TASKS.length, 6);
    assert.deepEqual(s.laneCounts, { automation: 2, agent: 2, person: 2 });
    assert.deepEqual(s.agentTasks, ["Funders", "Digest"]);
  });

  it("is deterministic and clamps bad input", () => {
    assert.deepEqual(simModel({ taskIndex: 3 }, "drafts"), simModel({ taskIndex: 3 }, "drafts"));
    assert.equal(simModel({ taskIndex: 99 }, "drafts").taskIndex, 5);
    assert.equal(simModel({ taskIndex: Number.NaN }, "x").taskIndex, 0);
    const odd = simModel({ privateData: 7, sendsOut: -3 }, "drafts");
    assert.equal(odd.privateData, 1);
    assert.equal(odd.sendsOut, 0);
  });

  it("drafts-only agent holds two trifecta legs and queues drafts for a person", () => {
    const s = simModel({ taskIndex: 5 }, "drafts");
    assert.equal(s.legs, 2);
    assert.equal(s.status, "Lower risk");
    assert.deepEqual(s.reviewQueue, ["Funders", "Digest"]);
    assert.deepEqual(s.sentUnreviewed, []);
  });

  it("autopilot agent has all three legs, sends unreviewed and is risky", () => {
    const s = simModel({ taskIndex: 5 }, "autopilot");
    assert.equal(s.legs, 3);
    assert.equal(s.risky, true);
    assert.equal(s.status, "Risky");
    assert.deepEqual(s.reviewQueue, []);
    assert.deepEqual(s.sentUnreviewed, ["Funders", "Digest"]);
  });

  it("person approval guards autopilot without removing a leg", () => {
    const s = simModel({ taskIndex: 5, personApproves: 1 }, "autopilot");
    assert.equal(s.legs, 3);
    assert.equal(s.risky, false);
    assert.equal(s.status, "Guarded");
    assert.deepEqual(s.reviewQueue, ["Funders", "Digest"]);
  });

  it("only agent tasks reached so far enter the queue", () => {
    assert.deepEqual(simModel({ taskIndex: 0 }, "drafts").reviewQueue, []);
    assert.deepEqual(simModel({ taskIndex: 1 }, "drafts").reviewQueue, []);
    assert.deepEqual(simModel({ taskIndex: 2 }, "drafts").reviewQueue, ["Funders"]);
    assert.equal(simModel({ taskIndex: 4 }, "drafts").activeLane, "person");
  });

  it("never calls unreviewed sends safe", () => {
    const s = simModel({ taskIndex: 5, privateData: 0, sendsOut: 1, personApproves: 0 }, "drafts");
    assert.equal(s.legs, 2);
    assert.equal(s.status, "Lower risk");
    assert.deepEqual(s.sentUnreviewed, ["Funders", "Digest"]);
  });

  it("variants differ only in sendsOut and personApproves", () => {
    const keys = Object.keys(VARIANTS.drafts).filter((k) => VARIANTS.drafts[k] !== VARIANTS.autopilot[k]);
    assert.deepEqual(keys.sort(), ["personApproves", "sendsOut"]);
  });
});
