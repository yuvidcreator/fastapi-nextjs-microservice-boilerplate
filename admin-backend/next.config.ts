import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'example.com',
        // Optional: use a wildcard for any pathname
        pathname: '**', 
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        // Optional: use a wildcard for any pathname
        pathname: '**', 
      },
      {
        protocol: 'https',
        hostname: '*.aws.com',
        // Optional: use a wildcard for any pathname
        pathname: '**',
      }
    ]
  },

  // Important for cookie-based auth
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET,DELETE,PATCH,POST,PUT',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version',
          },
        ],
      },
    ];
  },

  // Rewrites for API proxy (optional)
  // async rewrites() {
  //   return [
  //     {
  //       source: '/api/:path*',
  //       destination: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/:path*`,
  //     },
  //   ];
  // },
};

export default nextConfig;
