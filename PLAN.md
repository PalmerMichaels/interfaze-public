# Clean-Room Implementation Plan

## Public Concept Summary

Public descriptions describe a developer-facing AI API concept for deterministic tasks such as structured extraction, web data extraction, speech transcription, translation, classification, and configurable safety guardrails. This repository will implement an original TypeScript demonstration of that product category using deterministic local logic and synthetic fixtures only.

## Clean-Room Boundaries

- Do not use proprietary source code, private data, logos, visual design, copy, benchmark claims, or assets.
- Do not call real model providers, external APIs, protected websites, or third-party services.
- Use generated seed data and mocked integrations only.
- Avoid replicating branding or UI design; the deliverable is a neutral CLI/tool demonstration.
- Include clear disclaimers that this is not an affiliated product, not a real model, and not suitable for regulated decisions.

## Implementation

1. Create a TypeScript Node CLI named `deterministic-task-router-demo`.
2. Implement a local router that chooses a mocked processor from request content and schema hints.
3. Add deterministic processors for:
   - Document-like text extraction from synthetic OCR text.
   - Web extraction from synthetic HTML snippets.
   - Speech-to-text formatting from synthetic timestamped transcripts.
   - Translation using a tiny seeded phrase table.
   - Guardrail checks using local keyword rules.
   - Ticket classification using local keyword scoring.
4. Provide synthetic requests in `data/requests.json`.
5. Add tests and a validation script that exercise routing, schema-shaped output, and representative processor behavior.
6. Write a README with setup, usage, scope, and clean-room disclaimers.

## Validation

- `npm run build` compiles the TypeScript project.
- `npm test` runs Node test cases against compiled JavaScript.
- `npm run validate` runs build, tests, and a seeded end-to-end batch validation.

## Expected Deliverable

A runnable TypeScript CLI and seed dataset that demonstrate a public deterministic developer-task API concept without using real AI models, real customer data, proprietary behavior, or external integrations.
