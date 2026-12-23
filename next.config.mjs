export default {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingExcludes: {
    "/*": [".storage/**/*", ".env*", ".vercel/**/*", "concepts/**/*"],
  },
  devIndicators: false,
  serverExternalPackages: ["firebase-admin", "cloudinary"],
  experimental: { cpus: 3 },
  async redirects() {
    return [
      { source: "/about", destination: "/#profile", permanent: false },
      { source: "/projects/:slug", destination: "/projects", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
