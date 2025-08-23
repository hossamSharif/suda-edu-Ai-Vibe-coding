/**
 * File utilities for handling uploads and file operations
 * Enhanced with CDN optimization and advanced image processing
 */

import { 
  validateImageFile, 
  compressForWeb, 
  processCourseImage,
  generateOptimizedFilename,
  type ImageFormat,
} from './image-optimization';
import { getCDNAssetUrl, getCacheHeaders } from './cdn-config';

export type BucketName = 
  | 'course-thumbnails' 
  | 'course-content' 
  | 'user-avatars' 
  | 'payment-proofs' 
  | 'certificates' 
  | 'organization-logos';

/**
 * Convert a file to base64 string
 */
export const convertFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix to get base64 only
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

/**
 * Format file size in human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  return filename.split('.').pop()?.toLowerCase() || '';
};

/**
 * Get MIME type from file extension
 */
export const getMimeTypeFromExtension = (extension: string): string => {
  const mimeTypes: Record<string, string> = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    svg: 'image/svg+xml',
    
    // Videos
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    
    // Documents
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    rtf: 'application/rtf',
    
    // Audio
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    
    // Archives
    zip: 'application/zip',
    rar: 'application/vnd.rar',
    '7z': 'application/x-7z-compressed',
    
    // Presentations
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    
    // Spreadsheets
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
  
  return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
};

/**
 * Check if file is an image
 */
export const isImageFile = (file: File | string): boolean => {
  const mimeType = typeof file === 'string' 
    ? getMimeTypeFromExtension(getFileExtension(file))
    : file.type;
    
  return mimeType.startsWith('image/');
};

/**
 * Check if file is a video
 */
export const isVideoFile = (file: File | string): boolean => {
  const mimeType = typeof file === 'string' 
    ? getMimeTypeFromExtension(getFileExtension(file))
    : file.type;
    
  return mimeType.startsWith('video/');
};

/**
 * Check if file is a document
 */
export const isDocumentFile = (file: File | string): boolean => {
  const mimeType = typeof file === 'string' 
    ? getMimeTypeFromExtension(getFileExtension(file))
    : file.type;
    
  const documentTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/rtf',
  ];
  
  return documentTypes.includes(mimeType);
};

/**
 * Validate file against bucket constraints
 */
export const validateFileForBucket = (
  file: File, 
  bucket: BucketName,
  bucketConfig?: {
    allowedTypes: string[];
    maxSize: number;
  }
): { isValid: boolean; error?: string } => {
  if (!bucketConfig) {
    return { isValid: false, error: 'Bucket configuration not available' };
  }

  // Check file type
  if (!bucketConfig.allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: `File type ${file.type} is not allowed for ${bucket}. Allowed types: ${bucketConfig.allowedTypes.join(', ')}`
    };
  }

  // Check file size
  if (file.size > bucketConfig.maxSize) {
    return {
      isValid: false,
      error: `File size ${formatFileSize(file.size)} exceeds maximum allowed size of ${formatFileSize(bucketConfig.maxSize)}`
    };
  }

  return { isValid: true };
};

/**
 * Generate unique filename with timestamp
 */
export const generateUniqueFileName = (originalName: string, userId: string): string => {
  const timestamp = Date.now();
  const extension = getFileExtension(originalName);
  const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
  
  // Sanitize filename
  const sanitizedName = nameWithoutExt
    .replace(/[^a-zA-Z0-9\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF.-]/g, '-')
    .substring(0, 50); // Limit length
  
  return `${userId}/${timestamp}-${sanitizedName}${extension ? '.' + extension : ''}`;
};

/**
 * Extract user ID from file path
 */
export const getUserIdFromFilePath = (filePath: string): string | null => {
  const parts = filePath.split('/');
  return parts.length > 0 ? parts[0] : null;
};

/**
 * Check if user owns the file
 */
export const isFileOwnedByUser = (filePath: string, userId: string): boolean => {
  return filePath.startsWith(`${userId}/`);
};

/**
 * Create a file preview URL
 */
export const createFilePreviewUrl = (file: File): string => {
  return URL.createObjectURL(file);
};

/**
 * Revoke file preview URL to prevent memory leaks
 */
export const revokeFilePreviewUrl = (url: string): void => {
  URL.revokeObjectURL(url);
};

/**
 * Get appropriate icon name for file type
 */
export const getFileIconName = (file: File | string): string => {
  const mimeType = typeof file === 'string' 
    ? getMimeTypeFromExtension(getFileExtension(file))
    : file.type;

  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'music';
  if (mimeType === 'application/pdf') return 'file-text';
  if (mimeType.includes('word')) return 'file-text';
  if (mimeType.includes('excel') || mimeType.includes('sheet')) return 'file-spreadsheet';
  if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'presentation';
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('7z')) return 'archive';
  
  return 'file';
};

/**
 * Compress image file before upload (basic canvas-based compression)
 */
export const compressImageFile = (
  file: File, 
  maxWidth: number = 1920, 
  maxHeight: number = 1080, 
  quality: number = 0.8
): Promise<File> => {
  return new Promise((resolve, reject) => {
    if (!isImageFile(file)) {
      resolve(file);
      return;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img;
      
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx?.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            reject(new Error('Failed to compress image'));
          }
        },
        file.type,
        quality
      );
    };

    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = URL.createObjectURL(file);
  });
};

/**
 * Enhanced image validation using the new optimization utilities
 */
export const validateImageFileEnhanced = (
  file: File,
  type: 'thumbnail' | 'courseImage' | 'avatar' | 'document' = 'courseImage'
): { isValid: boolean; error?: string } => {
  return validateImageFile(file, type);
};

/**
 * Process file for CDN delivery with optimization
 */
export const processFileForCDN = async (
  file: File,
  options: {
    optimize?: boolean;
    format?: ImageFormat;
    generateMultipleSizes?: boolean;
  } = {}
): Promise<{
  original: File;
  optimized?: File;
  thumbnail?: File;
  metadata?: any;
}> => {
  const result: any = { original: file };
  
  // Only process images
  if (!isImageFile(file)) {
    return result;
  }
  
  try {
    const buffer = await file.arrayBuffer();
    const uint8Buffer = new Uint8Array(buffer);
    
    if (options.optimize) {
      // Compress for web delivery
      const optimizedBuffer = await compressForWeb(
        Buffer.from(uint8Buffer), 
        options.format || 'webp'
      );
      
      result.optimized = new File(
        [optimizedBuffer], 
        generateOptimizedFilename(file.name, undefined, options.format || 'webp'),
        { type: `image/${options.format || 'webp'}` }
      );
    }
    
    if (options.generateMultipleSizes) {
      // Process course image with multiple sizes
      const processed = await processCourseImage(Buffer.from(uint8Buffer), file.name);
      
      result.thumbnail = new File(
        [processed.thumbnail],
        generateOptimizedFilename(file.name, 'thumbnail', 'webp'),
        { type: 'image/webp' }
      );
      
      result.metadata = processed.metadata;
    }
  } catch (error) {
    console.warn('Failed to process image:', error);
  }
  
  return result;
};

/**
 * Get CDN URL for uploaded file
 */
export const getFileUrl = (
  filePath: string,
  options: {
    cdn?: boolean;
    version?: string;
    optimize?: boolean;
  } = {}
): string => {
  if (options.cdn) {
    return getCDNAssetUrl(filePath, { version: options.version });
  }
  
  return filePath;
};

/**
 * Get cache headers for uploaded file
 */
export const getFileCacheHeaders = (filePath: string): Record<string, string> => {
  return getCacheHeaders(filePath);
};

/**
 * Batch file processing for course materials
 */
export const processCourseFiles = async (
  files: File[]
): Promise<Array<{
  original: File;
  processed?: File;
  thumbnail?: File;
  type: 'image' | 'video' | 'document' | 'other';
  metadata?: any;
}>> => {
  const results = [];
  
  for (const file of files) {
    const type = isImageFile(file) ? 'image' 
                : isVideoFile(file) ? 'video'
                : isDocumentFile(file) ? 'document'
                : 'other';
    
    const result: any = { original: file, type };
    
    if (type === 'image') {
      const processed = await processFileForCDN(file, {
        optimize: true,
        format: 'webp',
        generateMultipleSizes: true,
      });
      
      result.processed = processed.optimized;
      result.thumbnail = processed.thumbnail;
      result.metadata = processed.metadata;
    }
    
    results.push(result);
  }
  
  return results;
};

/**
 * Generate responsive image srcset for CDN delivery
 */
export const generateImageSrcSet = (
  basePath: string,
  sizes: number[] = [320, 640, 768, 1024, 1280, 1920]
): string => {
  return sizes
    .map(size => `${getCDNAssetUrl(basePath, { 
      params: { w: size, q: 85, f: 'auto' } 
    })} ${size}w`)
    .join(', ');
};

/**
 * Get optimized image URL with parameters
 */
export const getOptimizedImageUrl = (
  imagePath: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'auto' | 'webp' | 'avif' | 'jpeg' | 'png';
  } = {}
): string => {
  const params: Record<string, string | number> = {};
  
  if (options.width) params.w = options.width;
  if (options.height) params.h = options.height;
  if (options.quality) params.q = options.quality;
  if (options.format && options.format !== 'auto') params.f = options.format;
  
  return getCDNAssetUrl(imagePath, { params });
};

/**
 * File upload progress tracking
 */
export interface FileUploadProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
  url?: string;
}

/**
 * Create file upload progress tracker
 */
export const createUploadProgressTracker = (
  files: File[]
): Map<string, FileUploadProgress> => {
  const tracker = new Map<string, FileUploadProgress>();
  
  files.forEach(file => {
    const key = `${file.name}-${file.size}-${file.lastModified}`;
    tracker.set(key, {
      file,
      progress: 0,
      status: 'pending',
    });
  });
  
  return tracker;
};

/**
 * Update upload progress
 */
export const updateUploadProgress = (
  tracker: Map<string, FileUploadProgress>,
  file: File,
  updates: Partial<Pick<FileUploadProgress, 'progress' | 'status' | 'error' | 'url'>>
): void => {
  const key = `${file.name}-${file.size}-${file.lastModified}`;
  const current = tracker.get(key);
  
  if (current) {
    tracker.set(key, { ...current, ...updates });
  }
};

/**
 * Get upload progress summary
 */
export const getUploadSummary = (
  tracker: Map<string, FileUploadProgress>
): {
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
  overallProgress: number;
} => {
  const values = Array.from(tracker.values());
  const total = values.length;
  const completed = values.filter(v => v.status === 'completed').length;
  const failed = values.filter(v => v.status === 'error').length;
  const inProgress = values.filter(v => v.status === 'uploading' || v.status === 'processing').length;
  const overallProgress = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  return {
    total,
    completed,
    failed,
    inProgress,
    overallProgress,
  };
};