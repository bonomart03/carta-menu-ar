import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fija la raíz a este proyecto (hay otro lockfile en la carpeta padre)
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
