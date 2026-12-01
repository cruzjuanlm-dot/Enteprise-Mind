import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@modelcontextprotocol/sdk", "zod"],
  // Include ontology files used at request time via fs (declarations and any seed fallback).
  outputFileTracingIncludes: {
    "/*": ["./ontology/seed/**/*", "./ontology/entities/**/*"],
  },
};

export default nextConfig;
