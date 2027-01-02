import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Keep links to the old static terms page working.
  async redirects() {
    return [{ source: "/Terms.html", destination: "/terms", permanent: true }];
  },
};

export default nextConfig;
