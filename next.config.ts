import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Build autocontenido para la imagen Docker (node server.js)
  output: 'standalone',
};

export default nextConfig;
