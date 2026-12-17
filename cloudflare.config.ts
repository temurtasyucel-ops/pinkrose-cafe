import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "d093e8b7e6f4d81879cb081e4f2a6d91",
  worker: defineWorker({
    name: "pinkrose-cafe",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: true,
    placement: {
      mode: "smart",
    },
    observability: {
      enabled: true,
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: bindings.text(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""),
      PINKROSE_LEGAL_NAME: bindings.secret(),
      SUPABASE_SECRET_KEY: bindings.secret(),
    },
  }),
});
