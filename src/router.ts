import { RouteDecision, TaskKind, TaskRequest, taskKinds } from "./types";

const keywordHints: Record<TaskKind, string[]> = {
  document_extraction: [
    "document",
    "ocr",
    "card",
    "invoice",
    "receipt",
    "extract fields",
    "identity"
  ],
  web_extraction: ["web", "html", "scrape", "profile", "page", "site"],
  speech_to_text: ["audio", "transcribe", "transcript", "speaker", "speech"],
  translation: ["translate", "translation", "language", "localized"],
  guardrails: ["guardrail", "safety", "policy", "allow", "flag", "risk"],
  classification: ["classify", "classification", "category", "label", "ticket"]
};

export function routeTask(request: TaskRequest): RouteDecision {
  const scores = Object.fromEntries(taskKinds.map((kind) => [kind, 0])) as Record<TaskKind, number>;
  const reasons: string[] = [];
  const schemaFields = Object.keys(request.schema).join(" ");
  const haystack = [request.prompt, schemaFields, request.input.text ?? "", request.input.sourceUrl ?? ""]
    .join(" ")
    .toLowerCase();

  const addScore = (kind: TaskKind, points: number, reason: string) => {
    scores[kind] += points;
    reasons.push(`${kind}: ${reason}`);
  };

  if (request.input.imageText) addScore("document_extraction", 5, "image-like text input is present");
  if (request.input.html) addScore("web_extraction", 5, "HTML input is present");
  if (request.input.audioTranscript) addScore("speech_to_text", 5, "timestamped audio transcript input is present");
  if (request.input.targetLanguages?.length) addScore("translation", 5, "target languages are present");
  if (request.input.labels?.length) addScore("classification", 4, "candidate labels are present");

  for (const kind of taskKinds) {
    for (const keyword of keywordHints[kind]) {
      if (haystack.includes(keyword)) {
        addScore(kind, 1, `matched keyword "${keyword}"`);
      }
    }
  }

  if (schemaFields.includes("flags") || schemaFields.includes("rationale")) {
    addScore("guardrails", 2, "schema contains safety-style fields");
  }

  const [winner] = taskKinds
    .map((kind) => ({ kind, score: scores[kind] }))
    .sort((left, right) => right.score - left.score || taskKinds.indexOf(left.kind) - taskKinds.indexOf(right.kind));

  const winningScore = winner.score || 1;

  return {
    kind: winner.score > 0 ? winner.kind : "classification",
    confidence: Number(Math.min(0.99, winningScore / (winningScore + 3)).toFixed(2)),
    reasons: reasons.filter((reason) => reason.startsWith(`${winner.kind}:`)).slice(0, 4),
    scores
  };
}
