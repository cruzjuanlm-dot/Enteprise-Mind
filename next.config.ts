import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@modelcontextprotocol/sdk", "zod"],
  // Ontology stays in this app. Governed units are read from KNOWLEDGE_REPO at request time.
  outputFileTracingIncludes: {
    "/*": [
      "./ontology/seed/**/*",
      "./ontology/entities/**/*",
      "./supabase/seed_entities.sql",
    ],
  },
};

export default nextConfig;
