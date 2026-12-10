import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  outputFileTracingRoot: path.resolve(),
  serverExternalPackages: [
    "@prisma/client",
    "@prisma/adapter-neon",
    "@neondatabase/serverless",
    "sql.js",
  ],
  outputFileTracingIncludes: {
    "/api/submissions": ["./node_modules/sql.js/dist/sql-wasm.wasm"],
  },
};

export default nextConfig;
