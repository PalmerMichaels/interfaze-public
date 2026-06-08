# Deterministic Task Router Demo

A clean-room TypeScript CLI that demonstrates a public product category: developer APIs that route tasks such as extraction, web parsing, transcription formatting, translation, guardrail checks, and classification into structured outputs.

This is a local demo. It does not run an AI model, call a third-party API, scrape real sites, process real documents, or use private data.

## What It Does

- Routes synthetic requests to mocked processors using deterministic heuristics.
- Shapes outputs according to simple request schemas.
- Demonstrates document-like extraction, synthetic HTML extraction, timestamped transcript formatting, phrase-table translation, local guardrail checks, and ticket classification.
- Includes seeded fixtures in `data/requests.json`.
- Includes tests and an end-to-end validation script.

## Install

```bash
npm install
```

## Run

```bash
npm run build
npm run demo
```

List seeded requests:

```bash
node dist/src/cli.js list
```

Run one request:

```bash
node dist/src/cli.js run --id synthetic-doc-card
```

## Validate

```bash
npm test
npm run validate
```

`npm run validate` compiles the project, runs the test suite, and verifies the seeded batch end to end.

## Clean-Room Scope

- Independent clean-room implementation based only on public descriptions of a deterministic developer-task API concept.
- No proprietary source, private data, copied visual design, logos, marketing copy, or assets are included.
- All examples are synthetic and use `mock://` or inline fixture data.
- No access controls are bypassed and no external services are called.
- The guardrail and classification outputs are simple keyword demonstrations, not safety systems.
- The tool is not suitable for medical, legal, financial, identity, security, or other regulated decisions.

## Project Structure

- `PLAN.md`: clean-room plan and boundaries.
- `src/router.ts`: deterministic task routing heuristics.
- `src/processors.ts`: mocked local processors.
- `src/cli.ts`: CLI entry point.
- `src/validate.ts`: seeded end-to-end validation.
- `data/requests.json`: synthetic seed requests.
- `test/router.test.ts`: Node test coverage.
