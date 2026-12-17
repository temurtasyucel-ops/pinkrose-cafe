import { spawnSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "PINKROSE_LEGAL_NAME",
  "SUPABASE_SECRET_KEY",
];

const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  throw new Error(`Cloudflare deployment is missing required environment variables: ${missing.join(", ")}`);
}

const dryRun = process.argv.includes("--dry-run");
const outputDirectory = ".cloudflare/output/v1";
const secretsFile = ".worker-secrets.json";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited with status ${result.status ?? "unknown"}`);
  }
}

writeFileSync(
  secretsFile,
  JSON.stringify({
    PINKROSE_LEGAL_NAME: process.env.PINKROSE_LEGAL_NAME,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  }),
  { mode: 0o600 },
);

try {
  if (!existsSync(outputDirectory)) run("npm", ["run", "build:vinext"]);
  const args = ["cf", "deploy", "--prebuilt", "--mode", "production", "--secrets-file", secretsFile];
  if (dryRun) args.push("--dry-run");
  run("npx", args);
} finally {
  rmSync(secretsFile, { force: true });
}
