import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@modelcontextprotocol/sdk", "zod"],
  // Files read with fs at request time. The unit index is generated in prebuild and is not committed.
  outputFileTracingIncludes: {
    "/*": [
      "./ontology/seed/**/*",
      "./ontology/entities/**/*",
      "./_control/ledgers/unit-index.json",
      "./_control/ledgers/*.md",
      "./_control/change-logs/**/*",
      "./_control/triage.md",
      "./projects/**/*",
      "./comps/**/*",
      "./core/**/*",
      "./INDEX.md",
      "./supabase/seed_entities.sql",
    ],
  },
};

export default nextConfig;
