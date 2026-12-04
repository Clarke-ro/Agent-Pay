import fs from "node:fs";
import path from "node:path";

// Load root .env when running via npm workspaces so AGENTPAY_API / NEXT_PUBLIC_API_URL work from root .env.
const rootEnv = path.resolve(import.meta.dirname, "../.env");
if (fs.existsSync(rootEnv)) {
  for (const line of fs.readFileSync(rootEnv, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*([^#\r\n]*)/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
}

/** @type {import('next').NextConfig} */
const apiOrigin = process.env.AGENTPAY_API || "http://127.0.0.1:4000";

export default {
  reactStrictMode: true,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  },
};
