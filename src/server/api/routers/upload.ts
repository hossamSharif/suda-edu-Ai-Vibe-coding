import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '@/server/api/trpc';
import { createServerSupabaseClient } from '@/lib/supabase';
import { TRPCError } from '@trpc/server';

/**
 * File Upload Router
 * 
 * Handles file uploads to Supabase Storage with proper validation,
 * security checks, and bucket management.
 */

// Supported file types for different buckets
const FILE_TYPE_CONFIG = {
  'course-thumbnails': {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    maxSize: 5 * 1024 * 1024, // 5MB
    description: 'Course thumbnail images'
  },
  'course-content': {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf', 'text/plain'],
    maxSize: 100 * 1024 * 1024, // 100MB
    description: 'Course content files'
  },
  'user-avatars': {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 2 * 1024 * 1024, // 2MB
    description: 'User avatar images'
  },
  'payment-proofs': {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    maxSize: 10 * 1024 * 1024, // 10MB
    description: 'Payment proof documents'
  },
  'certificates': {
    allowedTypes: ['application/pdf'],
    maxSize: 5 * 1024 * 1024, // 5MB
    description: 'Certificate PDFs'
  },
  'organization-logos': {
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    maxSize: 2 * 1024 * 1024, // 2MB
    description: 'Organization logo images'
  }
} as const;

type BucketName = keyof typeof FILE_TYPE_CONFIG;

const uploadInputSchema = z.object({
  fileName: z.string().min(1, 'File name is required'),
  fileType: z.string().min(1, 'File type is required'),
  fileSize: z.number().positive('File size must be positive'),
  bucket: z.enum(['course-thumbnails', 'course-content', 'user-avatars', 'payment-proofs', 'certificates', 'organization-logos']),
  file: z.string().min(1, 'File data is required'), // Base64 encoded file data
});

const deleteFileInputSchema = z.object({
  bucket: z.enum(['course-thumbnails', 'course-content', 'user-avatars', 'payment-proofs', 'certificates', 'organization-logos']),
  filePath: z.string().min(1, 'File path is required'),
});

const getSignedUrlInputSchema = z.object({
  bucket: z.enum(['course-thumbnails', 'course-content', 'user-avatars', 'payment-proofs', 'certificates', 'organization-logos']),
  filePath: z.string().min(1, 'File path is required'),
  expiresIn: z.number().optional().default(3600), // Default 1 hour
});

export const uploadRouter = createTRPCRouter({
  /**
   * Upload a file to Supabase Storage
   */
  uploadFile: protectedProcedure
    .input(uploadInputSchema)
    .mutation(async ({ input, ctx }) => {
      const { fileName, fileType, fileSize, bucket, file } = input;
      const userId = ctx.user.id;

      // Validate file type and size for the bucket
      const bucketConfig = FILE_TYPE_CONFIG[bucket];
      
      if (!bucketConfig.allowedTypes.includes(fileType as any)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `File type ${fileType} is not allowed for ${bucket}. Allowed types: ${bucketConfig.allowedTypes.join(', ')}`,
        });
      }

      if (fileSize > bucketConfig.maxSize) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `File size ${fileSize} exceeds maximum allowed size of ${bucketConfig.maxSize} bytes`,
        });
      }

      try {
        const supabase = createServerSupabaseClient();

        // Generate unique file path with user ID and timestamp
        const timestamp = Date.now();
        const fileExtension = fileName.split('.').pop();
        const uniqueFileName = `${userId}/${timestamp}-${fileName}`;

        // Convert base64 to buffer
        const fileBuffer = Buffer.from(file, 'base64');

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
          .from(bucket)
          .upload(uniqueFileName, fileBuffer, {
            contentType: fileType,
            cacheControl: '3600',
            upsert: false,
          });

        if (error) {
          console.error('Supabase storage upload error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to upload file: ${error.message}`,
          });
        }

        // Get public URL for public buckets
        const isPublicBucket = ['course-thumbnails', 'user-avatars', 'organization-logos'].includes(bucket);
        let publicUrl = '';

        if (isPublicBucket) {
          const { data: urlData } = supabase.storage
            .from(bucket)
            .getPublicUrl(uniqueFileName);
          publicUrl = urlData.publicUrl;
        }

        return {
          success: true,
          filePath: data.path,
          publicUrl: publicUrl || null,
          fileName: fileName,
          fileSize: fileSize,
          fileType: fileType,
          bucket: bucket,
          uploadedAt: new Date().toISOString(),
        };

      } catch (error) {
        console.error('File upload error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred during file upload',
        });
      }
    }),

  /**
   * Delete a file from Supabase Storage
   */
  deleteFile: protectedProcedure
    .input(deleteFileInputSchema)
    .mutation(async ({ input, ctx }) => {
      const { bucket, filePath } = input;
      const userId = ctx.user.id;

      try {
        const supabase = createServerSupabaseClient();

        // Security check: only allow users to delete their own files
        if (!filePath.startsWith(userId + '/')) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You can only delete your own files',
          });
        }

        const { error } = await supabase.storage
          .from(bucket)
          .remove([filePath]);

        if (error) {
          console.error('Supabase storage delete error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to delete file: ${error.message}`,
          });
        }

        return {
          success: true,
          message: 'File deleted successfully',
          deletedAt: new Date().toISOString(),
        };

      } catch (error) {
        console.error('File delete error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred during file deletion',
        });
      }
    }),

  /**
   * Get a signed URL for accessing private files
   */
  getSignedUrl: protectedProcedure
    .input(getSignedUrlInputSchema)
    .query(async ({ input, ctx }) => {
      const { bucket, filePath, expiresIn } = input;
      const userId = ctx.user.id;

      try {
        const supabase = createServerSupabaseClient();

        // Security check for private buckets
        const privateBuckets = ['course-content', 'payment-proofs', 'certificates'];
        if (privateBuckets.includes(bucket) && !filePath.startsWith(userId + '/')) {
          // Additional check: allow access if user is admin
          if (ctx.user.role !== 'ADMIN') {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: 'You can only access your own files',
            });
          }
        }

        const { data, error } = await supabase.storage
          .from(bucket)
          .createSignedUrl(filePath, expiresIn);

        if (error) {
          console.error('Signed URL generation error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to generate signed URL: ${error.message}`,
          });
        }

        return {
          signedUrl: data.signedUrl,
          expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
        };

      } catch (error) {
        console.error('Signed URL error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while generating signed URL',
        });
      }
    }),

  /**
   * Get bucket configuration and file limits
   */
  getBucketConfig: protectedProcedure
    .input(z.object({
      bucket: z.enum(['course-thumbnails', 'course-content', 'user-avatars', 'payment-proofs', 'certificates', 'organization-logos']),
    }))
    .query(({ input }) => {
      const { bucket } = input;
      return {
        bucket,
        config: FILE_TYPE_CONFIG[bucket],
      };
    }),

  /**
   * List files in user's directory within a bucket
   */
  listUserFiles: protectedProcedure
    .input(z.object({
      bucket: z.enum(['course-thumbnails', 'course-content', 'user-avatars', 'payment-proofs', 'certificates', 'organization-logos']),
      limit: z.number().optional().default(50),
      offset: z.number().optional().default(0),
    }))
    .query(async ({ input, ctx }) => {
      const { bucket, limit, offset } = input;
      const userId = ctx.user.id;

      try {
        const supabase = createServerSupabaseClient();

        const { data, error } = await supabase.storage
          .from(bucket)
          .list(userId + '/', {
            limit,
            offset,
            sortBy: { column: 'created_at', order: 'desc' },
          });

        if (error) {
          console.error('File list error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to list files: ${error.message}`,
          });
        }

        // Generate public URLs for public buckets
        const isPublicBucket = ['course-thumbnails', 'user-avatars', 'organization-logos'].includes(bucket);
        
        const files = data?.map(file => {
          let publicUrl = '';
          if (isPublicBucket) {
            const { data: urlData } = supabase.storage
              .from(bucket)
              .getPublicUrl(`${userId}/${file.name}`);
            publicUrl = urlData.publicUrl;
          }

          return {
            name: file.name,
            size: file.metadata?.size || 0,
            createdAt: file.created_at,
            updatedAt: file.updated_at,
            publicUrl: publicUrl || null,
            filePath: `${userId}/${file.name}`,
          };
        }) || [];

        return {
          files,
          totalCount: files.length,
        };

      } catch (error) {
        console.error('List files error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while listing files',
        });
      }
    }),
});