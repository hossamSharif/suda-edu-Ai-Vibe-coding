import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
import withBundleAnalyzer from '@next/bundle-analyzer';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Development performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
    // Disable webpack build worker to prevent Jest worker conflicts
    webpackBuildWorker: false,
    // Reduce memory usage
    workerThreads: false,
    // Optimize CSS loading
    optimizeCss: process.env.NODE_ENV === 'production',
  },
  
  // Allow cross-origin requests in development
  allowedDevOrigins: [
    'localhost:3000',
    '10.255.255.254:3000',
    '127.0.0.1:3000',
  ],
  
  // Minimal webpack optimizations to avoid CSS issues
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Enable filesystem caching for faster rebuilds
      config.cache = {
        type: 'filesystem',
        buildDependencies: {
          config: [__filename],
        },
      };
    }
    
    return config;
  },
  
  // Compression (SWC minification is enabled by default in Next.js 15)
  compress: true,
  
  // Development server optimizations
  onDemandEntries: {
    // Period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 25 * 1000,
    // Number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 2,
  },
  
  // Reduce worker-related issues (remove invalid swcMinify option)
  
  // Development mode specific optimizations
  ...(process.env.NODE_ENV === 'development' && {
    // Reduce concurrent workers
    productionBrowserSourceMaps: false,
    // Disable source maps in development to reduce memory
    compiler: {
      removeConsole: false,
    },
  }),
  
  // Enhanced image optimizations with CDN support
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'aufuafugpkkafayhtxzf.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 86400, // 24 hours
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Enable image optimization with Sharp
    loader: 'default',
    // Quality settings
    qualities: [85],
  },
  
  // Performance headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          }
        ],
      },
    ];
  },
};

// Bundle analyzer wrapper
const bundleAnalyzer = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

export default bundleAnalyzer(withNextIntl(nextConfig));
