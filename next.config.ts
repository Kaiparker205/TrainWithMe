import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['overcured-histiocytic-cinthia.ngrok-free.dev'],
  turbopack: {},
  async rewrites() {
    return [
      // Serve uploaded files through the API route so writes to the upload
      // directory don't land inside the project root and trigger Turbopack
      // recompilation.
      { source: "/uploads/:path*", destination: "/api/uploads/:path*" },
    ];
  },
  transpilePackages: ["leaflet", "react-leaflet"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  webpack: (config) => {
    // Find the existing CSS rule and patch it to skip URL resolution for leaflet
    const rules = config.module.rules as any[];
    rules.forEach((rule: any) => {
      if (rule.oneOf) {
        rule.oneOf.forEach((oneOfRule: any) => {
          if (
            oneOfRule.test instanceof RegExp &&
            oneOfRule.test.test(".css") &&
            oneOfRule.use
          ) {
            const uses = Array.isArray(oneOfRule.use) ? oneOfRule.use : [oneOfRule.use];
            uses.forEach((u: any) => {
              if (u?.loader?.includes("css-loader") && u.options) {
                const originalUrl = u.options.url;
                u.options.url = (url: string, resourcePath: string) => {
                  // Skip resolving Leaflet's relative image urls
                  if (resourcePath.includes("leaflet")) return false;
                  return typeof originalUrl === "function"
                    ? originalUrl(url, resourcePath)
                    : originalUrl !== false;
                };
              }
            });
          }
        });
      }
    });
    return config;
  },
};

export default nextConfig;
