import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.5", "*.trycloudflare.com"],
};

export default nextConfig;