import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Temporarily hide the portfolio. Remove this redirect to restore the homepage.
  async redirects() {
    return [
      { source: "/", destination: "/gobbler-escape", permanent: false },
    ];
  },
};

export default nextConfig;
