import type { NextConfig } from "next";

const API_ORIGIN =
  process.env.JOANTEE_API_ORIGIN || "https://web.joantee.com";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "via.placeholder.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "example.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "vjendhnminyvbwtfcygg.supabase.co",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "smqjlvagnvislyktprbp.supabase.co",
        port: "",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    // Browser calls same-origin /backend-api/* to avoid CORS blocks from web.joantee.com
    return [
      {
        source: "/backend-api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
