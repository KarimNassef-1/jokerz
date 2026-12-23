import assert from "node:assert/strict";
import test from "node:test";
import { buildRevealStatus } from "../lib/dashboard.js";
import { PARTICIPANTS } from "../lib/data.js";
import { normalizePrivateKey } from "../lib/firebase.js";

test("dashboard starts with no revealed assignments", () => {
  const rows = buildRevealStatus([]);
  assert.equal(rows.length, PARTICIPANTS.length);
  assert.deepEqual(rows[0], {
    name: PARTICIPANTS[0].name,
    drew: null,
    drawnBy: [],
  });
});

test("dashboard reports only recorded giver and recipient names", () => {
  const rows = buildRevealStatus([{ giver: "Mai salah", recipient: "Yomna" }]);
  const giver = rows.find(({ name }) => name === "Mai salah");
  const recipient = rows.find(({ name }) => name === "Yomna");
  const notYetRevealed = rows.find(({ name }) => name === "Merna Mohamed");

  assert.deepEqual(giver, { name: "Mai salah", drew: "Yomna", drawnBy: [] });
  assert.deepEqual(recipient, { name: "Yomna", drew: null, drawnBy: ["Mai salah"] });
  assert.deepEqual(notYetRevealed, { name: "Merna Mohamed", drew: null, drawnBy: [] });
});

test("normalizes escaped service-account PEM line breaks", () => {
  assert.equal(normalizePrivateKey("-----BEGIN PRIVATE KEY-----\\nkey-data\\n-----END PRIVATE KEY-----"), "-----BEGIN PRIVATE KEY-----\nkey-data\n-----END PRIVATE KEY-----");
  assert.equal(normalizePrivateKey("-----BEGIN PRIVATE KEY-----\nkey-data\n-----END PRIVATE KEY-----"), "-----BEGIN PRIVATE KEY-----\nkey-data\n-----END PRIVATE KEY-----");
});
