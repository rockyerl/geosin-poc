// Temporary: vendors contract protos until @geosint/contracts ships (web 001/02).
// Canonical protos for common, audit and entity; the drafts for the rest.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const contracts = resolve(root, "..", "geosint-contracts");

const draft = (spec, file) => `docs/specs/${spec}/contracts/${file}`;
const FILES = [
  ["proto/geosint/common/v1/common.proto", "proto/geosint/common/v1/common.proto"],
  ["proto/geosint/audit/v1/audit.proto", "proto/geosint/audit/v1/audit.proto"],
  ["proto/geosint/entity/v1/entity.proto", "proto/geosint/entity/v1/entity.proto"],
  ["proto/geosint/entity/v1/events.proto", "proto/geosint/entity/v1/events.proto"],
  [draft("002-entity-graph-services", "cases.proto"), "proto/geosint/cases/v1/cases.proto"],
  [draft("002-entity-graph-services", "graph.proto"), "proto/geosint/graph/v1/graph.proto"],
  [
    draft("002-entity-graph-services", "timeline.proto"),
    "proto/geosint/timeline/v1/timeline.proto",
  ],
  [draft("003-intelligence-geo-services", "jobs.proto"), "proto/geosint/jobs/v1/jobs.proto"],
  [
    draft("003-intelligence-geo-services", "intelligence.proto"),
    "proto/geosint/intelligence/v1/intelligence.proto",
  ],
  [draft("003-intelligence-geo-services", "geo.proto"), "proto/geosint/geo/v1/geo.proto"],
  [
    draft("004-collector-records-services", "records.proto"),
    "proto/geosint/records/v1/records.proto",
  ],
];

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
