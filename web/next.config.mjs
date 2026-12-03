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
