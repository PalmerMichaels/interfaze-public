export const taskKinds = [
  "document_extraction",
  "web_extraction",
  "speech_to_text",
  "translation",
  "guardrails",
  "classification"
] as const;

export type TaskKind = (typeof taskKinds)[number];

export type FieldType = "string" | "number" | "boolean" | "array";

export type SchemaShape = Record<string, FieldType>;

export interface TaskInput {
  text?: string;
  imageText?: string;
  html?: string;
  audioTranscript?: string;
  targetLanguages?: string[];
  labels?: string[];
  sourceUrl?: string;
}

export interface TaskRequest {
  id: string;
  prompt: string;
  schema: SchemaShape;
  input: TaskInput;
  expectedKind?: TaskKind;
}

export interface RouteDecision {
  kind: TaskKind;
  confidence: number;
  reasons: string[];
  scores: Record<TaskKind, number>;
}

export type TaskOutputValue = string | number | boolean | unknown[];

export type TaskOutput = Record<string, TaskOutputValue>;

export interface TaskResult {
  id: string;
  kind: TaskKind;
  route: RouteDecision;
  output: TaskOutput;
}
