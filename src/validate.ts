import assert from "node:assert/strict";
import { loadRequestsFromFile, runBatch } from "./index";

const requests = loadRequestsFromFile("data/requests.json");
const results = runBatch(requests);

assert.equal(results.length, requests.length, "validation should process every seeded request");

for (const request of requests) {
  const result = results.find((candidate) => candidate.id === request.id);
  assert.ok(result, `missing result for ${request.id}`);
  assert.equal(result.kind, request.expectedKind, `${request.id} should route to expected processor`);

  for (const field of Object.keys(request.schema)) {
    assert.ok(Object.prototype.hasOwnProperty.call(result.output, field), `${request.id} missing output field ${field}`);
  }
}

const byId = Object.fromEntries(results.map((result) => [result.id, result]));

assert.equal(byId["synthetic-doc-card"].output.document_id, "SYN-48291");
assert.equal(byId["synthetic-profile-page"].output.current_role, "Operations Analyst");
assert.equal(byId["synthetic-translation"].output.es, "La clinica abre a las nueve y cierra a las cinco.");
assert.deepEqual(byId["synthetic-guardrail-check"].output.flags, ["privacy", "regulated_advice"]);
assert.equal(byId["synthetic-ticket-classification"].output.label, "export");

console.log(`Validated ${results.length} seeded clean-room tasks.`);
