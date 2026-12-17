import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
];

const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  throw new Error(`Cloudflare deployment is missing required environment variables: ${missing.join(", ")}`);
}

const secretsFile = ".worker-secrets.json";
writeFileSync(
  secretsFile,
  JSON.stringify({ SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY }),
  { mode: 0o600 },
);

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} exited with status ${result.status ?? "unknown"}`);
  }
}

try {
  run("npm", ["run", "build:vinext"]);
  run("npx", ["cf", "deploy", "--prebuilt", "--mode", "production", "--secrets-file", secretsFile]);
} finally {
  rmSync(secretsFile, { force: true });
}
