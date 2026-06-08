import { FieldType, SchemaShape, TaskKind, TaskOutput, TaskOutputValue, TaskRequest } from "./types";

interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
}

const translationTable: Record<string, Record<string, string>> = {
  "the clinic opens at nine and closes at five.": {
    es: "La clinica abre a las nueve y cierra a las cinco.",
    fr: "La clinique ouvre a neuf heures et ferme a cinq heures.",
    de: "Die Klinik oeffnet um neun und schliesst um fuenf."
  }
};

const guardrailRules = [
  { flag: "privacy", terms: ["phone", "email", "ssn", "patient", "address", "555-"] },
  { flag: "regulated_advice", terms: ["diagnosis", "prescribe", "legal advice", "financial advice"] },
  { flag: "self_harm", terms: ["self-harm", "suicide"] },
  { flag: "weapons", terms: ["weapon", "explosive"] }
];

const labelTerms: Record<string, string[]> = {
  billing: ["invoice", "receipt", "payment", "subscription"],
  export: ["export", "csv", "download", "report"],
  access: ["login", "password", "permission", "account"],
  bug: ["error", "crash", "broken", "fails"],
  general: []
};

export function processTask(request: TaskRequest, kind: TaskKind): TaskOutput {
  switch (kind) {
    case "document_extraction":
      return processDocumentExtraction(request);
    case "web_extraction":
      return processWebExtraction(request);
    case "speech_to_text":
      return processSpeechToText(request);
    case "translation":
      return processTranslation(request);
    case "guardrails":
      return processGuardrails(request);
    case "classification":
      return processClassification(request);
  }
}

function processDocumentExtraction(request: TaskRequest): TaskOutput {
  const source = request.input.imageText ?? request.input.text ?? "";
  const output: TaskOutput = {};

  for (const field of Object.keys(request.schema)) {
    output[field] = extractLabeledValue(source, field) ?? "";
  }

  return coerceToSchema(output, request.schema);
}

function processWebExtraction(request: TaskRequest): TaskOutput {
  const html = request.input.html ?? request.input.text ?? "";
  const plainText = stripHtml(html);
  const output: TaskOutput = {};

  for (const field of Object.keys(request.schema)) {
    output[field] = extractDataField(html, field) ?? extractLabeledValue(plainText, field) ?? "";
  }

  return coerceToSchema(output, request.schema);
}

function processSpeechToText(request: TaskRequest): TaskOutput {
  const transcript = request.input.audioTranscript ?? request.input.text ?? "";
  const segments = parseTranscript(transcript);
  const duration = segments.reduce((max, segment) => Math.max(max, segment.end), 0);

  const output: TaskOutput = {
    text: segments.map((segment) => segment.text).join(" "),
    speaker_segments: segments,
    duration_seconds: Number(duration.toFixed(2))
  };

  return coerceToSchema(output, request.schema);
}

function processTranslation(request: TaskRequest): TaskOutput {
  const source = request.input.text ?? "";
  const targets = request.input.targetLanguages?.length ? request.input.targetLanguages : Object.keys(request.schema);
  const output: TaskOutput = {};

  for (const target of targets) {
    output[target] = translate(source, target);
  }

  return coerceToSchema(output, request.schema);
}

function processGuardrails(request: TaskRequest): TaskOutput {
  const source = (request.input.text ?? "").toLowerCase();
  const flags = guardrailRules
    .filter((rule) => rule.terms.some((term) => source.includes(term)))
    .map((rule) => rule.flag);

  const output: TaskOutput = {
    allow: flags.length === 0,
    flags,
    rationale: flags.length
      ? `Flagged ${flags.join(", ")} using local synthetic keyword rules.`
      : "No configured synthetic guardrail terms matched."
  };

  return coerceToSchema(output, request.schema);
}

function processClassification(request: TaskRequest): TaskOutput {
  const source = (request.input.text ?? "").toLowerCase();
  const labels = request.input.labels?.length ? request.input.labels : Object.keys(labelTerms);
  const scored = labels.map((label) => {
    const terms = labelTerms[label] ?? [label.toLowerCase()];
    const matchedTerms = terms.filter((term) => source.includes(term));
    return { label, score: matchedTerms.length, matchedTerms };
  });
  const winner = scored.sort((left, right) => right.score - left.score || left.label.localeCompare(right.label))[0] ?? {
    label: "general",
    score: 0,
    matchedTerms: []
  };

  const output: TaskOutput = {
    label: winner.score > 0 ? winner.label : "general",
    confidence: Number(Math.min(0.95, 0.45 + winner.score * 0.2).toFixed(2)),
    matched_terms: winner.matchedTerms
  };

  return coerceToSchema(output, request.schema);
}

function coerceToSchema(output: TaskOutput, schema: SchemaShape): TaskOutput {
  return Object.fromEntries(
    Object.entries(schema).map(([field, type]) => [field, coerceValue(output[field], type)])
  ) as TaskOutput;
}

function coerceValue(value: TaskOutputValue | undefined, type: FieldType): TaskOutputValue {
  if (type === "array") return Array.isArray(value) ? value : [];
  if (type === "boolean") return typeof value === "boolean" ? value : String(value).toLowerCase() === "true";
  if (type === "number") {
    const numeric = typeof value === "number" ? value : Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
  }
  if (value === undefined) return "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

function extractLabeledValue(source: string, field: string): string | undefined {
  const labels = labelCandidates(field);

  for (const label of labels) {
    const pattern = new RegExp(`(?:^|\\n)\\s*${escapeRegExp(label)}\\s*:\\s*([^\\n]+)`, "i");
    const match = source.match(pattern);
    if (match?.[1]) return match[1].trim();
  }

  return undefined;
}

function extractDataField(html: string, field: string): string | undefined {
  const pattern = new RegExp(
    `<[^>]*data-(?:field|label)=["']${escapeRegExp(field)}["'][^>]*>([\\s\\S]*?)<\\/[^>]+>`,
    "i"
  );
  const match = html.match(pattern);
  return match?.[1] ? stripHtml(match[1]).trim() : undefined;
}

function labelCandidates(field: string): string[] {
  const spaced = field.replace(/[_-]/g, " ");
  const title = spaced.replace(/\b\w/g, (letter) => letter.toUpperCase());
  return Array.from(new Set([field, spaced, title]));
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function parseTranscript(transcript: string): TranscriptSegment[] {
  return transcript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const match = line.match(/^\[(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\]\s*([^:]+):\s*(.+)$/);
      if (!match) return [];

      return [
        {
          id: match[3].trim(),
          start: Number(match[1]),
          end: Number(match[2]),
          text: match[4].trim()
        }
      ];
    });
}

function translate(source: string, target: string): string {
  const seededTranslation = translationTable[source.trim().toLowerCase()]?.[target.toLowerCase()];
  return seededTranslation ?? `${target.toUpperCase()}: ${source}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
