import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  outputFileTracingIncludes: { "/**": ["./data/**", "./public/geo/**"] },
  serverExternalPackages: ["exceljs", "unpdf"],
};

export default nextConfig;
