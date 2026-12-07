/** @type {import('next').NextConfig} */
const nextConfig = {
  // Some messaging clients fetch previews with a generic browser user agent.
  htmlLimitedBots: /.*/,
  experimental: {
    // Allow the 40 MiB campaign file plus its multipart envelope through rewrites.
    middlewareClientMaxBodySize: '41mb',
    proxyTimeout: 300000,
  },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "66.116.232.29" },
      { protocol: "https", hostname: "api.royace.in" },
      { protocol: "https", hostname: "**" },
    ],
  },
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    return [
      {
        source: "/product/:id/share-card.jpg",
        destination: "/images/royace-logo-card.jpg",
      },
      {
        source: "/product/:id/share-image",
        destination: "/images/royace-logo-card.jpg",
      },
      {
        source: "/uploads/:path*",
        destination: backendUrl.replace(/\/api\/?$/, "") + "/uploads/:path*",
      },
      {
        source: "/api/:path*",
        destination: `${backendUrl}/:path*`,
      },
    ];
  },
};
module.exports = nextConfig;
