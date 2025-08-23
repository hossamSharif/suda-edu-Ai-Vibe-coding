/**
 * Image optimization utilities for the educational platform
 * Handles image processing, CDN configuration, and Supabase Storage integration
 */

import sharp from 'sharp';

// Image optimization configurations
export const IMAGE_CONFIGS = {
  // Quality settings for different image types
  quality: {
    thumbnail: 80,
    medium: 85,
    high: 90,
    original: 95,
  },
  
  // Size presets for different use cases
  sizes: {
    thumbnail: { width: 150, height: 150 },
    small: { width: 300, height: 200 },
    medium: { width: 600, height: 400 },
    large: { width: 1200, height: 800 },
    hero: { width: 1920, height: 1080 },
  },
  
  // Supported formats
  formats: ['webp', 'avif', 'jpeg', 'png'] as const,
  
  // Maximum file sizes (in bytes)
  maxSizes: {
    thumbnail: 100 * 1024, // 100KB
    courseImage: 2 * 1024 * 1024, // 2MB
    avatar: 500 * 1024, // 500KB
    document: 10 * 1024 * 1024, // 10MB
  },
} as const;

export type ImageSize = keyof typeof IMAGE_CONFIGS.sizes;
export type ImageQuality = keyof typeof IMAGE_CONFIGS.quality;
export type ImageFormat = typeof IMAGE_CONFIGS.formats[number];

/**
 * Optimize image using Sharp
 */
export async function optimizeImage(
  buffer: Buffer,
  options: {
    size?: ImageSize;
    quality?: ImageQuality;
    format?: ImageFormat;
    width?: number;
    height?: number;
  } = {}
): Promise<Buffer> {
  let processor = sharp(buffer);
  
  // Resize if size preset or custom dimensions provided
  if (options.size) {
    const { width, height } = IMAGE_CONFIGS.sizes[options.size];
    processor = processor.resize(width, height, {
      fit: 'cover',
      position: 'center',
    });
  } else if (options.width || options.height) {
    processor = processor.resize(options.width, options.height, {
      fit: 'cover',
      position: 'center',
    });
  }
  
  // Apply format and quality
  const quality = options.quality ? IMAGE_CONFIGS.quality[options.quality] : IMAGE_CONFIGS.quality.medium;
  
  switch (options.format) {
    case 'webp':
      processor = processor.webp({ quality });
      break;
    case 'avif':
      processor = processor.avif({ quality });
      break;
    case 'png':
      processor = processor.png({ quality });
      break;
    case 'jpeg':
    default:
      processor = processor.jpeg({ quality });
      break;
  }
  
  return processor.toBuffer();
}

/**
 * Generate multiple sizes and formats for responsive images
 */
export async function generateResponsiveImages(
  buffer: Buffer,
  baseName: string
): Promise<{
  images: Array<{
    buffer: Buffer;
    filename: string;
    size: ImageSize;
    format: ImageFormat;
  }>;
}> {
  const images: Array<{
    buffer: Buffer;
    filename: string;
    size: ImageSize;
    format: ImageFormat;
  }> = [];
  
  // Generate different sizes
  const sizes: ImageSize[] = ['thumbnail', 'small', 'medium', 'large'];
  const formats: ImageFormat[] = ['webp', 'avif', 'jpeg'];
  
  for (const size of sizes) {
    for (const format of formats) {
      const optimized = await optimizeImage(buffer, { size, format, quality: 'medium' });
      images.push({
        buffer: optimized,
        filename: `${baseName}-${size}.${format}`,
        size,
        format,
      });
    }
  }
  
  return { images };
}

/**
 * Validate image file
 */
export function validateImageFile(
  file: File,
  type: keyof typeof IMAGE_CONFIGS.maxSizes = 'courseImage'
): { isValid: boolean; error?: string } {
  // Check file type
  if (!file.type.startsWith('image/')) {
    return { isValid: false, error: 'File must be an image' };
  }
  
  // Check file size
  const maxSize = IMAGE_CONFIGS.maxSizes[type];
  if (file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return { isValid: false, error: `File size must be less than ${maxSizeMB}MB` };
  }
  
  // Check file format
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, error: 'Unsupported image format. Please use JPEG, PNG, WebP, or AVIF' };
  }
  
  return { isValid: true };
}

/**
 * Get optimized image URL for Next.js Image component
 */
export function getOptimizedImageUrl(
  src: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'auto' | 'webp' | 'avif';
  } = {}
): string {
  if (!src) return '';
  
  // If it's already a Supabase Storage URL, return as is (Next.js will optimize)
  if (src.includes('supabase.co/storage/')) {
    return src;
  }
  
  // For external URLs, let Next.js handle optimization
  return src;
}

/**
 * Generate image srcSet for responsive images
 */
export function generateSrcSet(
  baseSrc: string,
  sizes: number[] = [480, 768, 1024, 1280, 1920]
): string {
  return sizes
    .map(size => `${getOptimizedImageUrl(baseSrc, { width: size })} ${size}w`)
    .join(', ');
}

/**
 * CDN URL generator for production
 */
export function getCDNUrl(path: string): string {
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (isDevelopment) {
    return path;
  }
  
  // In production, use Vercel's CDN or custom CDN
  const cdnDomain = process.env.NEXT_PUBLIC_CDN_DOMAIN || process.env.NEXT_PUBLIC_APP_URL;
  
  if (cdnDomain && !path.startsWith('http')) {
    return `${cdnDomain}${path.startsWith('/') ? '' : '/'}${path}`;
  }
  
  return path;
}

/**
 * Image blur placeholder generator
 */
export async function generateBlurPlaceholder(
  buffer: Buffer
): Promise<string> {
  const placeholder = await sharp(buffer)
    .resize(10, 10, { fit: 'cover' })
    .jpeg({ quality: 50 })
    .toBuffer();
  
  const base64 = placeholder.toString('base64');
  return `data:image/jpeg;base64,${base64}`;
}

/**
 * Image metadata extractor
 */
export async function getImageMetadata(
  buffer: Buffer
): Promise<{
  width: number;
  height: number;
  format: string;
  size: number;
  hasAlpha: boolean;
}> {
  const metadata = await sharp(buffer).metadata();
  
  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    size: buffer.length,
    hasAlpha: metadata.hasAlpha || false,
  };
}

/**
 * Compress image for web delivery
 */
export async function compressForWeb(
  buffer: Buffer,
  targetFormat: ImageFormat = 'webp'
): Promise<Buffer> {
  const metadata = await sharp(buffer).metadata();
  const isLargeImage = (metadata.width || 0) * (metadata.height || 0) > 1920 * 1080;
  
  let processor = sharp(buffer);
  
  // Auto-resize very large images
  if (isLargeImage) {
    processor = processor.resize(1920, 1080, {
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  
  // Apply progressive loading and optimization
  switch (targetFormat) {
    case 'webp':
      return processor
        .webp({ 
          quality: 85,
          progressive: true,
          effort: 6,
        })
        .toBuffer();
        
    case 'avif':
      return processor
        .avif({
          quality: 80,
          effort: 6,
        })
        .toBuffer();
        
    case 'jpeg':
      return processor
        .jpeg({
          quality: 85,
          progressive: true,
          optimiseScans: true,
        })
        .toBuffer();
        
    case 'png':
      return processor
        .png({
          quality: 85,
          progressive: true,
          compressionLevel: 9,
        })
        .toBuffer();
        
    default:
      return processor.toBuffer();
  }
}

/**
 * Image processing pipeline for course materials
 */
export async function processCourseImage(
  buffer: Buffer,
  filename: string
): Promise<{
  thumbnail: Buffer;
  medium: Buffer;
  large: Buffer;
  original: Buffer;
  metadata: {
    width: number;
    height: number;
    format: string;
    size: number;
  };
}> {
  const metadata = await getImageMetadata(buffer);
  
  const [thumbnail, medium, large, original] = await Promise.all([
    optimizeImage(buffer, { size: 'thumbnail', format: 'webp', quality: 'thumbnail' }),
    optimizeImage(buffer, { size: 'medium', format: 'webp', quality: 'medium' }),
    optimizeImage(buffer, { size: 'large', format: 'webp', quality: 'high' }),
    compressForWeb(buffer, 'webp'),
  ]);
  
  return {
    thumbnail,
    medium,
    large,
    original,
    metadata,
  };
}

/**
 * Generate image filename with optimization suffix
 */
export function generateOptimizedFilename(
  originalFilename: string,
  size?: ImageSize,
  format?: ImageFormat
): string {
  const ext = format || 'webp';
  const baseName = originalFilename.replace(/\.[^/.]+$/, '');
  const suffix = size ? `-${size}` : '';
  
  return `${baseName}${suffix}.${ext}`;
}