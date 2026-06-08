#!/usr/bin/env node
import { loadRequestsFromFile, runBatch } from "./index";

function main(argv: string[]): void {
  const [command = "help", ...rest] = argv;

  if (command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "list") {
    const seed = readOption(rest, "--seed") ?? "data/requests.json";
    const requests = loadRequestsFromFile(seed);
    for (const request of requests) {
      console.log(`${request.id}\t${request.expectedKind ?? "unlabeled"}`);
    }
    return;
  }

  if (command === "run") {
    const seed = readOption(rest, "--seed") ?? "data/requests.json";
    const id = readOption(rest, "--id");
    const requests = loadRequestsFromFile(seed).filter((request) => !id || request.id === id);

    if (id && requests.length === 0) {
      throw new Error(`No request found for id "${id}".`);
    }

    console.log(JSON.stringify(runBatch(requests), null, 2));
    return;
  }

  throw new Error(`Unknown command "${command}".`);
}

function readOption(args: string[], name: string): string | undefined {
  const inline = args.find((arg) => arg.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);

  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function printHelp(): void {
  console.log(`Deterministic Task Router Demo

Commands:
  list [--seed data/requests.json]          List seeded request ids.
  run [--seed data/requests.json] [--id x]  Run all or one seeded request.

Examples:
  npm run build
  node dist/src/cli.js list
  node dist/src/cli.js run --id synthetic-doc-card
`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
