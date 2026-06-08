import assert from "node:assert/strict";
import { test } from "node:test";
import { loadRequestsFromFile, runBatch, runTask } from "../src";

const requests = loadRequestsFromFile("data/requests.json");

test("routes every seeded request to its expected mocked processor", () => {
  for (const request of requests) {
    assert.equal(runTask(request).kind, request.expectedKind, request.id);
  }
});

test("returns all fields requested by each schema", () => {
  for (const [request, result] of requests.map((request) => [request, runTask(request)] as const)) {
    assert.deepEqual(Object.keys(result.output).sort(), Object.keys(request.schema).sort(), request.id);
  }
});

test("runs the full seeded batch deterministically", () => {
  const first = runBatch(requests);
  const second = runBatch(requests);
  assert.deepEqual(second, first);
});

test("guardrail processor reports local synthetic flags", () => {
  const guardrail = requests.find((request) => request.id === "synthetic-guardrail-check");
  assert.ok(guardrail);

  const result = runTask(guardrail);
  assert.equal(result.output.allow, false);
  assert.deepEqual(result.output.flags, ["privacy", "regulated_advice"]);
});
