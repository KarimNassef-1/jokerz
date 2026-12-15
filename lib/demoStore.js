import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getOrganizer, getParticipants } from "./data";

const storePath = path.join(process.cwd(), ".data", "demo.json");

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPin(pin, stored) {
  const [salt, hash] = stored.split(":");
  const actual = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function initialState() {
  const participants = getParticipants();
  const organizer = getOrganizer();
  return {
    status: "not_generated",
    generatedAt: null,
    publishedAt: null,
    participants: participants.map(({ name, pin, gender }, index) => ({
      id: `participant-${index + 1}`,
      name,
      gender,
      pinHash: hashPin(pin),
      last_login: null,
      login_count: 0,
    })),
    organizer: { name: organizer.name, pinHash: hashPin(organizer.pin) },
    assignments: [],
  };
}

export function readDemoStore() {
  if (!fs.existsSync(storePath)) {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(initialState(), null, 2));
  }
  return JSON.parse(fs.readFileSync(storePath, "utf8"));
}

export function writeDemoStore(state) {
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify(state, null, 2));
}

export function verifyParticipantPin(name, pin) {
  const state = readDemoStore();
  const participant = state.participants.find((item) => item.name === name);
  return participant && verifyPin(pin, participant.pinHash) ? participant : null;
}

export function verifyOrganizerPin(name, pin) {
  const state = readDemoStore();
  return state.organizer.name === name && verifyPin(pin, state.organizer.pinHash);
}
