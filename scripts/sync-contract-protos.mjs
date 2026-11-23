// Temporary: vendors contract protos until @geosint/contracts ships (web 001/02).
// Canonical built protos from geosint-contracts `development` (the gateway-facing set).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const contracts = resolve(root, "..", "geosint-contracts");

const PROTOS = [
  "common/v1/common.proto",
  "audit/v1/audit.proto",
  "entity/v1/entity.proto",
  "entity/v1/events.proto",
  "cases/v1/cases.proto",
  "graph/v1/graph.proto",
  "timeline/v1/timeline.proto",
  "jobs/v1/jobs.proto",
  "intelligence/v1/intelligence.proto",
  "geo/v1/geo.proto",
  "records/v1/records.proto",
];
const FILES = PROTOS.map((path) => [`proto/geosint/${path}`, `proto/geosint/${path}`]);

if (!existsSync(contracts)) {
  process.stderr.write(
    `../geosint-contracts not found at ${contracts}. Clone it side by side with geosint-web.\n`,
  );
  process.exit(1);
}

for (const [source, destination] of FILES) {
  const from = join(contracts, source);
  if (!existsSync(from)) {
    process.stderr.write(`Missing contract source: ${source}\n`);
    process.exit(1);
  }
  const to = join(root, destination);
  mkdirSync(dirname(to), { recursive: true });
  const header = `// Vendored from geosint-contracts/${source}. Do not edit. Regenerate: pnpm gen:contracts.\n`;
  writeFileSync(to, header + readFileSync(from, "utf8"));
}
