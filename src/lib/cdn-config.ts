/**
 * CDN configuration and asset management
 * Handles asset delivery optimization and caching strategies
 */

/**
 * CDN configuration for different environments
 */
export const CDN_CONFIG = {
  development: {
    domain: 'localhost:8080',
    protocol: 'http',
    enableCompression: false,
    cacheHeaders: false,
  },
  production: {
    domain: process.env.NEXT_PUBLIC_CDN_DOMAIN || process.env.NEXT_PUBLIC_APP_URL,
    protocol: 'https',
    enableCompression: true,
    cacheHeaders: true,
    regions: ['auto'], // Vercel Edge Network handles this
  },
} as const;

/**
 * Cache control headers for different asset types
 */
export const CACHE_HEADERS = {
  // Static assets (images, fonts, etc.)
  static: {
    'Cache-Control': 'public, max-age=31536000, immutable', // 1 year
    'CDN-Cache-Control': 'public, max-age=31536000',
  },
  
  // Dynamic content with versioning
  versioned: {
    'Cache-Control': 'public, max-age=86400, s-maxage=31536000', // 1 day browser, 1 year CDN
    'CDN-Cache-Control': 'public, max-age=31536000',
  },
  
  // API responses
  api: {
    'Cache-Control': 'public, max-age=300, s-maxage=600', // 5min browser, 10min CDN
    'CDN-Cache-Control': 'public, max-age=600',
  },
  
  // User-generated content
  ugc: {
    'Cache-Control': 'public, max-age=3600, s-maxage=86400', // 1 hour browser, 1 day CDN
    'CDN-Cache-Control': 'public, max-age=86400',
  },
  
  // No cache for sensitive content
  noCache: {
    'Cache-Control': 'private, no-cache, no-store, must-revalidate',
    'CDN-Cache-Control': 'private, no-cache',
    'Pragma': 'no-cache',
    'Expires': '0',
  },
} as const;

/**
 * Asset type classifications
 */
export const ASSET_TYPES = {
  images: {
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg'],
    cacheType: 'static' as keyof typeof CACHE_HEADERS,
    maxAge: 31536000, // 1 year
  },
  fonts: {
    extensions: ['.woff', '.woff2', '.otf', '.ttf', '.eot'],
    cacheType: 'static' as keyof typeof CACHE_HEADERS,
    maxAge: 31536000, // 1 year
  },
  scripts: {
    extensions: ['.js', '.mjs'],
    cacheType: 'versioned' as keyof typeof CACHE_HEADERS,
    maxAge: 86400, // 1 day
  },
  styles: {
    extensions: ['.css'],
    cacheType: 'versioned' as keyof typeof CACHE_HEADERS,
    maxAge: 86400, // 1 day
  },
  documents: {
    extensions: ['.pdf', '.doc', '.docx', '.ppt', '.pptx'],
    cacheType: 'ugc' as keyof typeof CACHE_HEADERS,
    maxAge: 3600, // 1 hour
  },
  videos: {
    extensions: ['.mp4', '.webm', '.ogg', '.avi', '.mov'],
    cacheType: 'ugc' as keyof typeof CACHE_HEADERS,
    maxAge: 3600, // 1 hour
  },
  audio: {
    extensions: ['.mp3', '.wav', '.ogg', '.aac'],
    cacheType: 'ugc' as keyof typeof CACHE_HEADERS,
    maxAge: 3600, // 1 hour
  },
} as const;

/**
 * Get current environment configuration
 */
export function getCDNConfig() {
  const env = process.env.NODE_ENV as keyof typeof CDN_CONFIG;
  return CDN_CONFIG[env] || CDN_CONFIG.development;
}

/**
 * Generate CDN URL for an asset
 */
export function getCDNAssetUrl(path: string, options: {
  version?: string;
  params?: Record<string, string | number>;
} = {}): string {
  const config = getCDNConfig();
  
  // Handle absolute URLs
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  
  // Handle Supabase Storage URLs
  if (path.includes('supabase.co/storage/')) {
    return path;
  }
  
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  
  // Add version parameter for cache busting
  const url = new URL(normalizedPath, `${config.protocol}://${config.domain}`);
  
  if (options.version) {
    url.searchParams.set('v', options.version);
  }
  
  // Add additional parameters
  if (options.params) {
    Object.entries(options.params).forEach(([key, value]) => {
      url.searchParams.set(key, String(value));
    });
  }
  
  return url.toString();
}

/**
 * Get cache headers for an asset type
 */
export function getCacheHeaders(assetPath: string): Record<string, string> {
  const extension = '.' + assetPath.split('.').pop()?.toLowerCase();
  
  // Find asset type
  const assetType = Object.entries(ASSET_TYPES).find(([_, config]) =>
    config.extensions.includes(extension)
  );
  
  if (!assetType) {
    return CACHE_HEADERS.api;
  }
  
  const [_, config] = assetType;
  return CACHE_HEADERS[config.cacheType];
}

/**
 * Generate resource hints for preloading
 */
export function generateResourceHints(assets: Array<{
  href: string;
  type: 'preload' | 'prefetch' | 'preconnect' | 'dns-prefetch';
  as?: 'script' | 'style' | 'image' | 'font' | 'document';
  crossorigin?: boolean;
}>) {
  return assets.map(asset => ({
    rel: asset.type,
    href: getCDNAssetUrl(asset.href),
    ...(asset.as && { as: asset.as }),
    ...(asset.crossorigin && { crossOrigin: 'anonymous' }),
  }));
}

/**
 * Critical resources for preloading
 */
export const CRITICAL_RESOURCES = {
  fonts: [
    {
      href: '/fonts/NotoSansArabic-Regular.woff2',
      type: 'preload' as const,
      as: 'font' as const,
      crossorigin: true,
    },
    {
      href: '/fonts/NotoSansArabic-Bold.woff2',
      type: 'preload' as const,
      as: 'font' as const,
      crossorigin: true,
    },
  ],
  styles: [
    {
      href: '/globals.css',
      type: 'preload' as const,
      as: 'style' as const,
    },
  ],
  scripts: [
    {
      href: '/_next/static/chunks/polyfills.js',
      type: 'preload' as const,
      as: 'script' as const,
    },
  ],
  images: [
    {
      href: '/images/logo.svg',
      type: 'preload' as const,
      as: 'image' as const,
    },
  ],
};

/**
 * External service preconnections
 */
export const EXTERNAL_PRECONNECTS = [
  {
    href: 'https://aufuafugpkkafayhtxzf.supabase.co',
    type: 'preconnect' as const,
  },
  {
    href: 'https://js.stripe.com',
    type: 'preconnect' as const,
  },
  {
    href: 'https://fonts.googleapis.com',
    type: 'preconnect' as const,
  },
  {
    href: 'https://fonts.gstatic.com',
    type: 'preconnect' as const,
    crossorigin: true,
  },
];

/**
 * Image optimization parameters for CDN
 */
export function getImageCDNParams(options: {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  
  if (options.width) params.w = options.width;
  if (options.height) params.h = options.height;
  if (options.quality) params.q = options.quality;
  if (options.format && options.format !== 'auto') params.f = options.format;
  if (options.fit) params.fit = options.fit;
  
  return params;
}

/**
 * Generate responsive image URLs with CDN optimization
 */
export function generateResponsiveImageUrls(
  baseSrc: string,
  sizes: number[] = [640, 750, 828, 1080, 1200, 1920]
): Array<{ src: string; width: number; }> {
  return sizes.map(width => ({
    src: getCDNAssetUrl(baseSrc, {
      params: getImageCDNParams({ width, quality: 85, format: 'auto' }),
    }),
    width,
  }));
}

/**
 * Asset versioning for cache busting
 */
export function getAssetVersion(): string {
  // In production, use build timestamp or deployment hash
  if (process.env.NODE_ENV === 'production') {
    return process.env.NEXT_PUBLIC_BUILD_ID || 
           process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
           Date.now().toString();
  }
  
  // In development, use timestamp for hot reloading
  return Date.now().toString();
}

/**
 * Performance monitoring for CDN assets
 */
export function trackAssetPerformance(assetUrl: string, loadTime: number) {
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
    // Track asset load performance
    try {
      // Send to analytics service
      if ('navigator' in window && 'sendBeacon' in navigator) {
        const data = JSON.stringify({
          type: 'asset_performance',
          url: assetUrl,
          loadTime,
          timestamp: Date.now(),
        });
        
        navigator.sendBeacon('/api/analytics/performance', data);
      }
    } catch (error) {
      console.warn('Failed to track asset performance:', error);
    }
  }
}

/**
 * Service Worker cache strategy configuration
 */
export const SW_CACHE_STRATEGIES = {
  // Cache First - for static assets
  static: {
    strategy: 'CacheFirst',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    maxEntries: 100,
  },
  
  // Stale While Revalidate - for API responses
  api: {
    strategy: 'StaleWhileRevalidate',
    maxAge: 5 * 60, // 5 minutes
    maxEntries: 50,
  },
  
  // Network First - for dynamic content
  dynamic: {
    strategy: 'NetworkFirst',
    maxAge: 60 * 60, // 1 hour
    maxEntries: 30,
  },
} as const;

/**
 * Bandwidth-aware loading
 */
export function shouldLoadHighQualityImages(): boolean {
  if (typeof window === 'undefined') return true;
  
  // Check for slow connection
  if ('connection' in navigator) {
    const connection = (navigator as any).connection;
    if (connection) {
      // Don't load high quality on slow connections
      if (connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g') {
        return false;
      }
      
      // Consider data saver mode
      if (connection.saveData) {
        return false;
      }
    }
  }
  
  return true;
}