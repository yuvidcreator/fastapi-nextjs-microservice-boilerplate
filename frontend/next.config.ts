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
  
  // async rewrites() {
  //   return [
  //     {
  //       source: '/api/:path*', // Optional: proxy API calls in development
  //       destination: 'http://localhost:8080/:path*',
  //     },
  //   ];
  // },
};

export default nextConfig;
