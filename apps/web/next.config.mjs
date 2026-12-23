import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  // The workspace root, so the standalone output contains the shared packages.
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  transpilePackages: ['@portfolio/api-client', '@portfolio/design-tokens', '@portfolio/flow-sim'],
};

// Security headers are not configured here: src/proxy.ts is their single place.
export default nextConfig;
