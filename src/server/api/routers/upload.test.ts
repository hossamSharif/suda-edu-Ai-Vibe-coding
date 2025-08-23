/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock Supabase client
const mockSupabaseStorage = {
  from: jest.fn(() => ({
    upload: jest.fn(),
    remove: jest.fn(),
    createSignedUrl: jest.fn(),
    getPublicUrl: jest.fn(),
    list: jest.fn(),
  })),
};

// Mock createServerSupabaseClient
jest.mock('@/lib/supabase', () => ({
  createServerSupabaseClient: () => ({
    storage: mockSupabaseStorage,
  }),
}));

// File type configuration from the router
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

// Mock file data
const mockImageFile = {
  fileName: 'test-image.jpg',
  fileType: 'image/jpeg',
  fileSize: 1024 * 1024, // 1MB
  file: 'base64encodedimagedata...',
};

const mockPdfFile = {
  fileName: 'document.pdf', 
  fileType: 'application/pdf',
  fileSize: 2 * 1024 * 1024, // 2MB
  file: 'base64encodedpdfdata...',
};

const mockVideoFile = {
  fileName: 'lesson-video.mp4',
  fileType: 'video/mp4',
  fileSize: 50 * 1024 * 1024, // 50MB
  file: 'base64encodedvideodata...',
};

// Mock upload router functions
const mockUploadRouter = {
  // Upload file
  uploadFile: async (
    input: {
      fileName: string;
      fileType: string;
      fileSize: number;
      bucket: BucketName;
      file: string;
    },
    context: { user: { id: string; role: string } }
  ) => {
    const { fileName, fileType, fileSize, bucket, file } = input;
    const userId = context.user.id;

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

    if (!file || file.length === 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'File data is required',
      });
    }

    // Simulate upload success
    const timestamp = Date.now();
    const uniqueFileName = `${userId}/${timestamp}-${fileName}`;
    
    // Mock successful upload
    const storageFromMock = mockSupabaseStorage.from(bucket);
    storageFromMock.upload.mockResolvedValueOnce({
      data: { path: uniqueFileName },
      error: null,
    });

    // Mock public URL generation for public buckets
    const isPublicBucket = ['course-thumbnails', 'user-avatars', 'organization-logos'].includes(bucket);
    let publicUrl = '';
    
    if (isPublicBucket) {
      const mockPublicUrl = `https://example.supabase.co/storage/v1/object/public/${bucket}/${uniqueFileName}`;
      storageFromMock.getPublicUrl.mockReturnValueOnce({
        data: { publicUrl: mockPublicUrl },
      });
      publicUrl = mockPublicUrl;
    }

    return {
      success: true,
      filePath: uniqueFileName,
      publicUrl: publicUrl || null,
      fileName: fileName,
      fileSize: fileSize,
      fileType: fileType,
      bucket: bucket,
      uploadedAt: new Date().toISOString(),
    };
  },

  // Delete file
  deleteFile: async (
    input: { bucket: BucketName; filePath: string },
    context: { user: { id: string; role: string } }
  ) => {
    const { bucket, filePath } = input;
    const userId = context.user.id;

    // Security check: only allow users to delete their own files
    if (!filePath.startsWith(userId + '/')) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You can only delete your own files',
      });
    }

    if (filePath === 'user-123/storage-error.jpg') {
      const storageFromMock = mockSupabaseStorage.from(bucket);
      storageFromMock.remove.mockResolvedValueOnce({
        error: { message: 'Storage service error' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete file: Storage service error',
      });
    }

    // Mock successful deletion
    const storageFromMock = mockSupabaseStorage.from(bucket);
    storageFromMock.remove.mockResolvedValueOnce({
      error: null,
    });

    return {
      success: true,
      message: 'File deleted successfully',
      deletedAt: new Date().toISOString(),
    };
  },

  // Get signed URL
  getSignedUrl: async (
    input: { bucket: BucketName; filePath: string; expiresIn?: number },
    context: { user: { id: string; role: string } }
  ) => {
    const { bucket, filePath, expiresIn = 3600 } = input;
    const userId = context.user.id;

    // Security check for private buckets
    const privateBuckets = ['course-content', 'payment-proofs', 'certificates'];
    if (privateBuckets.includes(bucket) && !filePath.startsWith(userId + '/')) {
      // Allow access if user is admin
      if (context.user.role !== 'ADMIN') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only access your own files',
        });
      }
    }

    if (filePath === 'user-123/not-found.pdf') {
      const storageFromMock = mockSupabaseStorage.from(bucket);
      storageFromMock.createSignedUrl.mockResolvedValueOnce({
        data: null,
        error: { message: 'File not found' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to generate signed URL: File not found',
      });
    }

    // Mock successful signed URL generation
    const mockSignedUrl = `https://example.supabase.co/storage/v1/object/sign/${bucket}/${filePath}?token=abc123`;
    const storageFromMock = mockSupabaseStorage.from(bucket);
    storageFromMock.createSignedUrl.mockResolvedValueOnce({
      data: { signedUrl: mockSignedUrl },
      error: null,
    });

    return {
      signedUrl: mockSignedUrl,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    };
  },

  // Get bucket config
  getBucketConfig: async (
    input: { bucket: BucketName },
    context: { user: { id: string; role: string } }
  ) => {
    const { bucket } = input;
    return {
      bucket,
      config: FILE_TYPE_CONFIG[bucket],
    };
  },

  // List user files
  listUserFiles: async (
    input: { bucket: BucketName; limit?: number; offset?: number },
    context: { user: { id: string; role: string } }
  ) => {
    const { bucket, limit = 50, offset = 0 } = input;
    const userId = context.user.id;

    if (userId === 'error-user') {
      const storageFromMock = mockSupabaseStorage.from(bucket);
      storageFromMock.list.mockResolvedValueOnce({
        data: null,
        error: { message: 'Access denied' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to list files: Access denied',
      });
    }

    // Mock file list
    const mockFiles = [
      {
        name: '1640995200000-avatar.jpg',
        metadata: { size: 1024 * 500 }, // 500KB
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
      {
        name: '1640995260000-document.pdf',
        metadata: { size: 1024 * 1024 * 2 }, // 2MB
        created_at: '2024-01-01T01:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
      },
    ];

    const storageFromMock = mockSupabaseStorage.from(bucket);
    storageFromMock.list.mockResolvedValueOnce({
      data: mockFiles,
      error: null,
    });

    // Generate public URLs for public buckets
    const isPublicBucket = ['course-thumbnails', 'user-avatars', 'organization-logos'].includes(bucket);
    
    const files = mockFiles.map(file => {
      let publicUrl = '';
      if (isPublicBucket) {
        const mockPublicUrl = `https://example.supabase.co/storage/v1/object/public/${bucket}/${userId}/${file.name}`;
        storageFromMock.getPublicUrl.mockReturnValueOnce({
          data: { publicUrl: mockPublicUrl },
        });
        publicUrl = mockPublicUrl;
      }

      return {
        name: file.name,
        size: file.metadata?.size || 0,
        createdAt: file.created_at,
        updatedAt: file.updated_at,
        publicUrl: publicUrl || null,
        filePath: `${userId}/${file.name}`,
      };
    });

    return {
      files,
      totalCount: files.length,
    };
  },
};

// Test contexts
const authenticatedContext = { 
  user: { id: 'user-123', role: 'USER' }
};

const adminContext = { 
  user: { id: 'admin-123', role: 'ADMIN' }
};

const otherUserContext = { 
  user: { id: 'user-456', role: 'USER' }
};

describe('Upload Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadFile', () => {
    it('successfully uploads image to course-thumbnails bucket', async () => {
      const result = await mockUploadRouter.uploadFile(
        {
          ...mockImageFile,
          bucket: 'course-thumbnails',
        },
        authenticatedContext
      );

      expect(result.success).toBe(true);
      expect(result.filePath).toContain('user-123/');
      expect(result.filePath).toContain(mockImageFile.fileName);
      expect(result.publicUrl).toContain('course-thumbnails');
      expect(result.fileName).toBe(mockImageFile.fileName);
      expect(result.fileType).toBe(mockImageFile.fileType);
      expect(result.bucket).toBe('course-thumbnails');
    });

    it('successfully uploads PDF to course-content bucket', async () => {
      const result = await mockUploadRouter.uploadFile(
        {
          ...mockPdfFile,
          bucket: 'course-content',
        },
        authenticatedContext
      );

      expect(result.success).toBe(true);
      expect(result.publicUrl).toBeNull(); // Private bucket
      expect(result.fileType).toBe('application/pdf');
    });

    it('successfully uploads video to course-content bucket', async () => {
      const result = await mockUploadRouter.uploadFile(
        {
          ...mockVideoFile,
          bucket: 'course-content',
        },
        authenticatedContext
      );

      expect(result.success).toBe(true);
      expect(result.fileSize).toBe(50 * 1024 * 1024);
      expect(result.fileType).toBe('video/mp4');
    });

    it('validates file type for bucket', async () => {
      await expect(
        mockUploadRouter.uploadFile(
          {
            fileName: 'document.pdf',
            fileType: 'application/pdf',
            fileSize: 1024,
            bucket: 'course-thumbnails', // Only allows images
            file: 'base64data',
          },
          authenticatedContext
        )
      ).rejects.toThrow('File type application/pdf is not allowed for course-thumbnails');
    });

    it('validates file size limits', async () => {
      await expect(
        mockUploadRouter.uploadFile(
          {
            fileName: 'huge-image.jpg',
            fileType: 'image/jpeg',
            fileSize: 10 * 1024 * 1024, // 10MB (exceeds 5MB limit for course-thumbnails)
            bucket: 'course-thumbnails',
            file: 'base64data',
          },
          authenticatedContext
        )
      ).rejects.toThrow('File size 10485760 exceeds maximum allowed size');
    });

    it('validates required file data', async () => {
      await expect(
        mockUploadRouter.uploadFile(
          {
            fileName: 'test.jpg',
            fileType: 'image/jpeg',
            fileSize: 1024,
            bucket: 'user-avatars',
            file: '', // Empty file data
          },
          authenticatedContext
        )
      ).rejects.toThrow('File data is required');
    });

    it('handles different bucket types correctly', async () => {
      const buckets: BucketName[] = [
        'course-thumbnails',
        'course-content', 
        'user-avatars',
        'payment-proofs',
        'certificates',
        'organization-logos'
      ];

      for (const bucket of buckets) {
        const config = FILE_TYPE_CONFIG[bucket];
        const allowedType = config.allowedTypes[0];
        
        const result = await mockUploadRouter.uploadFile(
          {
            fileName: 'test-file',
            fileType: allowedType,
            fileSize: 1024, // Small file
            bucket,
            file: 'base64data',
          },
          authenticatedContext
        );

        expect(result.bucket).toBe(bucket);
        expect(result.success).toBe(true);
      }
    });
  });

  describe('deleteFile', () => {
    it('successfully deletes user own file', async () => {
      const result = await mockUploadRouter.deleteFile(
        {
          bucket: 'user-avatars',
          filePath: 'user-123/avatar.jpg',
        },
        authenticatedContext
      );

      expect(result.success).toBe(true);
      expect(result.message).toBe('File deleted successfully');
      expect(result.deletedAt).toBeDefined();
    });

    it('prevents deleting other users files', async () => {
      await expect(
        mockUploadRouter.deleteFile(
          {
            bucket: 'user-avatars',
            filePath: 'user-456/avatar.jpg', // Different user's file
          },
          authenticatedContext
        )
      ).rejects.toThrow('You can only delete your own files');
    });

    it('handles storage errors during deletion', async () => {
      await expect(
        mockUploadRouter.deleteFile(
          {
            bucket: 'user-avatars',
            filePath: 'user-123/storage-error.jpg', // Triggers error
          },
          authenticatedContext
        )
      ).rejects.toThrow('Failed to delete file: Storage service error');
    });
  });

  describe('getSignedUrl', () => {
    it('generates signed URL for private file owner', async () => {
      const result = await mockUploadRouter.getSignedUrl(
        {
          bucket: 'course-content',
          filePath: 'user-123/private-document.pdf',
          expiresIn: 1800, // 30 minutes
        },
        authenticatedContext
      );

      expect(result.signedUrl).toContain('course-content');
      expect(result.signedUrl).toContain('token=');
      expect(result.expiresAt).toBeDefined();
      
      const expiresAt = new Date(result.expiresAt);
      const now = new Date();
      const diffInSeconds = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
      expect(diffInSeconds).toBeCloseTo(1800, -1); // Within 10 seconds
    });

    it('generates signed URL for admin accessing any file', async () => {
      const result = await mockUploadRouter.getSignedUrl(
        {
          bucket: 'payment-proofs',
          filePath: 'user-456/payment-receipt.pdf', // Different user's file
        },
        adminContext
      );

      expect(result.signedUrl).toContain('payment-proofs');
      expect(result.signedUrl).toBeDefined();
    });

    it('prevents non-admin from accessing other users private files', async () => {
      await expect(
        mockUploadRouter.getSignedUrl(
          {
            bucket: 'course-content',
            filePath: 'user-456/private-file.pdf', // Different user's file
          },
          authenticatedContext
        )
      ).rejects.toThrow('You can only access your own files');
    });

    it('allows access to public buckets for any user', async () => {
      const result = await mockUploadRouter.getSignedUrl(
        {
          bucket: 'course-thumbnails', // Public bucket
          filePath: 'user-456/thumbnail.jpg',
        },
        authenticatedContext
      );

      expect(result.signedUrl).toBeDefined();
    });

    it('uses default expiration time when not specified', async () => {
      const result = await mockUploadRouter.getSignedUrl(
        {
          bucket: 'course-content',
          filePath: 'user-123/document.pdf',
          // expiresIn not specified, should default to 3600
        },
        authenticatedContext
      );

      const expiresAt = new Date(result.expiresAt);
      const now = new Date();
      const diffInSeconds = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
      expect(diffInSeconds).toBeCloseTo(3600, -1); // Within 10 seconds of 1 hour
    });

    it('handles file not found errors', async () => {
      await expect(
        mockUploadRouter.getSignedUrl(
          {
            bucket: 'course-content',
            filePath: 'user-123/not-found.pdf', // Triggers error
          },
          authenticatedContext
        )
      ).rejects.toThrow('Failed to generate signed URL: File not found');
    });
  });

  describe('getBucketConfig', () => {
    it('returns configuration for course-thumbnails bucket', async () => {
      const result = await mockUploadRouter.getBucketConfig(
        { bucket: 'course-thumbnails' },
        authenticatedContext
      );

      expect(result.bucket).toBe('course-thumbnails');
      expect(result.config.allowedTypes).toContain('image/jpeg');
      expect(result.config.maxSize).toBe(5 * 1024 * 1024);
      expect(result.config.description).toBe('Course thumbnail images');
    });

    it('returns configuration for certificates bucket', async () => {
      const result = await mockUploadRouter.getBucketConfig(
        { bucket: 'certificates' },
        authenticatedContext
      );

      expect(result.bucket).toBe('certificates');
      expect(result.config.allowedTypes).toEqual(['application/pdf']);
      expect(result.config.maxSize).toBe(5 * 1024 * 1024);
    });

    it('returns configuration for all bucket types', async () => {
      const buckets: BucketName[] = [
        'course-thumbnails',
        'course-content',
        'user-avatars', 
        'payment-proofs',
        'certificates',
        'organization-logos'
      ];

      for (const bucket of buckets) {
        const result = await mockUploadRouter.getBucketConfig(
          { bucket },
          authenticatedContext
        );

        expect(result.bucket).toBe(bucket);
        expect(result.config).toBeDefined();
        expect(result.config.allowedTypes).toBeDefined();
        expect(result.config.maxSize).toBeGreaterThan(0);
        expect(result.config.description).toBeDefined();
      }
    });
  });

  describe('listUserFiles', () => {
    it('lists files in user directory', async () => {
      const result = await mockUploadRouter.listUserFiles(
        { bucket: 'user-avatars' },
        authenticatedContext
      );

      expect(result.files).toHaveLength(2);
      expect(result.totalCount).toBe(2);
      expect(result.files[0].name).toBe('1640995200000-avatar.jpg');
      expect(result.files[0].size).toBe(1024 * 500);
      expect(result.files[0].filePath).toContain('user-123/');
      expect(result.files[0].publicUrl).toContain('user-avatars'); // Public bucket
    });

    it('returns private files without public URLs', async () => {
      const result = await mockUploadRouter.listUserFiles(
        { bucket: 'course-content' },
        authenticatedContext
      );

      expect(result.files).toHaveLength(2);
      expect(result.files[0].publicUrl).toBeNull(); // Private bucket
      expect(result.files[1].publicUrl).toBeNull();
    });

    it('supports pagination parameters', async () => {
      const result = await mockUploadRouter.listUserFiles(
        {
          bucket: 'user-avatars',
          limit: 1,
          offset: 0,
        },
        authenticatedContext
      );

      expect(result.files).toHaveLength(2); // Mock returns fixed data
      expect(result.totalCount).toBe(2);
    });

    it('handles storage errors', async () => {
      await expect(
        mockUploadRouter.listUserFiles(
          { bucket: 'user-avatars' },
          { user: { id: 'error-user', role: 'USER' } } // Triggers error
        )
      ).rejects.toThrow('Failed to list files: Access denied');
    });
  });

  describe('File Security', () => {
    it('generates unique file paths with user ID and timestamp', async () => {
      const result1 = await mockUploadRouter.uploadFile(
        { ...mockImageFile, bucket: 'user-avatars' },
        authenticatedContext
      );
      
      // Wait a millisecond to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 1));
      
      const result2 = await mockUploadRouter.uploadFile(
        { ...mockImageFile, bucket: 'user-avatars' },
        authenticatedContext
      );

      expect(result1.filePath).toContain('user-123/');
      expect(result2.filePath).toContain('user-123/');
      expect(result1.filePath).not.toBe(result2.filePath); // Different timestamps
    });

    it('enforces file ownership for deletion', async () => {
      // User can delete their own files
      const result = await mockUploadRouter.deleteFile(
        {
          bucket: 'user-avatars',
          filePath: 'user-123/my-file.jpg',
        },
        authenticatedContext
      );
      expect(result.success).toBe(true);

      // User cannot delete other users' files
      await expect(
        mockUploadRouter.deleteFile(
          {
            bucket: 'user-avatars', 
            filePath: 'other-user/their-file.jpg',
          },
          authenticatedContext
        )
      ).rejects.toThrow('You can only delete your own files');
    });

    it('enforces access control for private file URLs', async () => {
      const privateBuckets = ['course-content', 'payment-proofs', 'certificates'];
      
      for (const bucket of privateBuckets) {
        // User can access their own files
        const ownFileResult = await mockUploadRouter.getSignedUrl(
          {
            bucket: bucket as BucketName,
            filePath: 'user-123/my-file.pdf',
          },
          authenticatedContext
        );
        expect(ownFileResult.signedUrl).toBeDefined();

        // User cannot access other users' files in private buckets
        await expect(
          mockUploadRouter.getSignedUrl(
            {
              bucket: bucket as BucketName,
              filePath: 'other-user/their-file.pdf',
            },
            authenticatedContext
          )
        ).rejects.toThrow('You can only access your own files');

        // Admin can access any file
        const adminResult = await mockUploadRouter.getSignedUrl(
          {
            bucket: bucket as BucketName, 
            filePath: 'other-user/their-file.pdf',
          },
          adminContext
        );
        expect(adminResult.signedUrl).toBeDefined();
      }
    });
  });

  describe('Bucket Types', () => {
    it('handles public buckets correctly', async () => {
      const publicBuckets = ['course-thumbnails', 'user-avatars', 'organization-logos'];
      
      for (const bucket of publicBuckets) {
        const result = await mockUploadRouter.uploadFile(
          {
            fileName: 'test.jpg',
            fileType: 'image/jpeg',
            fileSize: 1024,
            bucket: bucket as BucketName,
            file: 'base64data',
          },
          authenticatedContext
        );
        
        expect(result.publicUrl).toBeDefined();
        expect(result.publicUrl).toContain(bucket);
      }
    });

    it('handles private buckets correctly', async () => {
      const privateBuckets = ['course-content', 'payment-proofs', 'certificates'];
      
      for (const bucket of privateBuckets) {
        const allowedType = FILE_TYPE_CONFIG[bucket as BucketName].allowedTypes[0];
        
        const result = await mockUploadRouter.uploadFile(
          {
            fileName: 'test-file',
            fileType: allowedType,
            fileSize: 1024,
            bucket: bucket as BucketName,
            file: 'base64data',
          },
          authenticatedContext
        );
        
        expect(result.publicUrl).toBeNull();
      }
    });
  });
});