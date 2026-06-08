import fs from "node:fs";
import path from "node:path";
import { processTask } from "./processors";
import { routeTask } from "./router";
import { FieldType, TaskRequest, TaskResult, taskKinds } from "./types";

const fieldTypes = new Set<FieldType>(["string", "number", "boolean", "array"]);

export function loadRequestsFromFile(filePath: string): TaskRequest[] {
  const resolvedPath = path.resolve(filePath);
  const raw = fs.readFileSync(resolvedPath, "utf8");
  const parsed = JSON.parse(raw) as unknown;

  if (!Array.isArray(parsed)) {
    throw new Error(`Expected ${filePath} to contain an array of task requests.`);
  }

  return parsed.map(validateRequest);
}

export function runTask(request: TaskRequest): TaskResult {
  const route = routeTask(request);
  return {
    id: request.id,
    kind: route.kind,
    route,
    output: processTask(request, route.kind)
  };
}

export function runBatch(requests: TaskRequest[]): TaskResult[] {
  return requests.map(runTask);
}

function validateRequest(value: unknown, index: number): TaskRequest {
  if (!value || typeof value !== "object") {
    throw new Error(`Request at index ${index} must be an object.`);
  }

  const candidate = value as TaskRequest;
  if (!candidate.id || typeof candidate.id !== "string") throw new Error(`Request ${index} is missing id.`);
  if (!candidate.prompt || typeof candidate.prompt !== "string") throw new Error(`Request ${candidate.id} is missing prompt.`);
  if (!candidate.input || typeof candidate.input !== "object") throw new Error(`Request ${candidate.id} is missing input.`);
  if (!candidate.schema || typeof candidate.schema !== "object") throw new Error(`Request ${candidate.id} is missing schema.`);

  for (const [field, type] of Object.entries(candidate.schema)) {
    if (!fieldTypes.has(type)) throw new Error(`Request ${candidate.id} has invalid schema type for ${field}.`);
  }

  if (candidate.expectedKind && !taskKinds.includes(candidate.expectedKind)) {
    throw new Error(`Request ${candidate.id} has invalid expectedKind.`);
  }

  return candidate;
}

export type { TaskKind, TaskOutput, TaskRequest, TaskResult } from "./types";
