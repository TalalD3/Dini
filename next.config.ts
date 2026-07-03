import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep the native ONNX runtime out of the bundler so the embedding model loads.
  serverExternalPackages: ["@huggingface/transformers"],
};

export default nextConfig;
