'use client';

import { useState, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Upload, X, File, Image, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  /** The storage bucket to upload to */
  bucket: 'course-thumbnails' | 'course-content' | 'user-avatars' | 'payment-proofs' | 'certificates' | 'organization-logos';
  /** Accept specific file types (optional - will use bucket defaults) */
  accept?: string;
  /** Maximum number of files to upload */
  maxFiles?: number;
  /** Custom max file size in bytes (optional - will use bucket defaults) */
  maxSize?: number;
  /** Currently uploaded file URLs */
  value?: string[];
  /** Callback when files are uploaded successfully */
  onChange: (urls: string[]) => void;
  /** Error callback */
  onError?: (error: string) => void;
  /** Custom class name */
  className?: string;
  /** Whether upload area is disabled */
  disabled?: boolean;
  /** Show file preview thumbnails */
  showPreview?: boolean;
  /** Custom upload area text */
  uploadText?: string;
  /** Helper text below upload area */
  helperText?: string;
}

interface FileWithPreview {
  file: File;
  preview: string;
  id: string;
  uploading: boolean;
  error?: string;
  uploadedUrl?: string;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (fileType: string) => {
  if (fileType.startsWith('image/')) return Image;
  return File;
};

export function FileUpload({
  bucket,
  accept,
  maxFiles = 1,
  maxSize,
  value = [],
  onChange,
  onError,
  className,
  disabled = false,
  showPreview = true,
  uploadText,
  helperText,
}: FileUploadProps) {
  const t = useTranslations('components.fileUpload');
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get bucket configuration
  const { data: bucketConfig } = api.upload.getBucketConfig.useQuery({ bucket });

  // Upload mutation
  const uploadMutation = api.upload.uploadFile.useMutation({
    onSuccess: (data, variables, context: any) => {
      const fileId = context.fileId;
      setFiles(prev => prev.map(file => 
        file.id === fileId 
          ? { ...file, uploading: false, uploadedUrl: data.publicUrl || data.filePath }
          : file
      ));

      // Update parent component with new URLs
      const newUrls = files
        .filter(f => f.uploadedUrl || f.id === fileId)
        .map(f => f.id === fileId ? (data.publicUrl || data.filePath) : f.uploadedUrl!);
      
      onChange([...value, ...newUrls]);
    },
    onError: (error, variables, context: any) => {
      const fileId = context.fileId;
      const errorMessage = error.message;
      
      setFiles(prev => prev.map(file => 
        file.id === fileId 
          ? { ...file, uploading: false, error: errorMessage }
          : file
      ));

      onError?.(errorMessage);
    },
  });

  const convertFileToBase64 = (file: File): Promise<string> => {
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

  const validateFile = (file: File): string | null => {
    if (!bucketConfig) return 'Configuration not loaded';

    // Check file type
    const allowedTypes = bucketConfig.config.allowedTypes;
    if (!allowedTypes.includes(file.type)) {
      return t('errors.invalidType', { 
        type: file.type, 
        allowed: allowedTypes.join(', ') 
      });
    }

    // Check file size
    const maxSizeBytes = maxSize || bucketConfig.config.maxSize;
    if (file.size > maxSizeBytes) {
      return t('errors.fileTooLarge', { 
        size: formatFileSize(file.size), 
        maxSize: formatFileSize(maxSizeBytes) 
      });
    }

    return null;
  };

  const handleFiles = useCallback(async (fileList: FileList) => {
    if (disabled) return;

    const newFiles = Array.from(fileList);
    
    // Check max files limit
    if (files.length + newFiles.length + value.length > maxFiles) {
      onError?.(t('errors.tooManyFiles', { maxFiles }));
      return;
    }

    const validFiles: FileWithPreview[] = [];

    for (const file of newFiles) {
      const error = validateFile(file);
      
      const fileWithPreview: FileWithPreview = {
        file,
        preview: URL.createObjectURL(file),
        id: `${Date.now()}-${Math.random()}`,
        uploading: !error,
        error,
      };

      validFiles.push(fileWithPreview);

      // Start upload if file is valid
      if (!error) {
        try {
          const base64 = await convertFileToBase64(file);
          uploadMutation.mutate(
            {
              fileName: file.name,
              fileType: file.type,
              fileSize: file.size,
              bucket,
              file: base64,
            },
            { context: { fileId: fileWithPreview.id } } as any
          );
        } catch (uploadError) {
          fileWithPreview.uploading = false;
          fileWithPreview.error = 'Failed to process file';
        }
      }
    }

    setFiles(prev => [...prev, ...validFiles]);
  }, [files, value, maxFiles, disabled, bucket, uploadMutation, onError, bucketConfig, maxSize, t]);

  const removeFile = (fileId: string) => {
    setFiles(prev => {
      const file = prev.find(f => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== fileId);
    });
  };

  const removeUploadedFile = (url: string) => {
    const newUrls = value.filter(u => u !== url);
    onChange(newUrls);
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setDragActive(true);
    }
  }, []);

  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const acceptTypes = accept || bucketConfig?.config.allowedTypes.join(',') || '*';
  const maxSizeBytes = maxSize || bucketConfig?.config.maxSize || 0;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Upload Area */}
      <div
        className={cn(
          'relative border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer',
          'hover:border-blue-400 hover:bg-blue-50/50',
          dragActive && 'border-blue-400 bg-blue-50',
          disabled && 'opacity-50 cursor-not-allowed',
          'rtl:text-right ltr:text-left'
        )}
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={openFileDialog}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={maxFiles > 1}
          accept={acceptTypes}
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-col items-center justify-center text-center">
          <Upload className="w-8 h-8 text-gray-400 mb-2" />
          <p className="text-sm font-medium text-gray-900 mb-1">
            {uploadText || t('clickToUpload')}
          </p>
          <p className="text-xs text-gray-500">
            {t('dragAndDrop')}
          </p>
          
          {bucketConfig && (
            <div className="mt-2 text-xs text-gray-400">
              <p>{t('maxSize')}: {formatFileSize(maxSizeBytes)}</p>
              <p>{t('allowedTypes')}: {bucketConfig.config.allowedTypes.join(', ')}</p>
              {maxFiles > 1 && <p>{t('maxFiles')}: {maxFiles}</p>}
            </div>
          )}
          
          {helperText && (
            <p className="mt-2 text-xs text-gray-500">{helperText}</p>
          )}
        </div>
      </div>

      {/* File List */}
      {(files.length > 0 || value.length > 0) && (
        <div className="space-y-2">
          {/* Currently uploaded files */}
          {value.map((url, index) => (
            <div
              key={url}
              className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg"
            >
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-800">
                  {t('uploadedFile')} {index + 1}
                </span>
              </div>
              <button
                onClick={() => removeUploadedFile(url)}
                className="text-red-600 hover:text-red-800 transition-colors"
                disabled={disabled}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          {/* Files being processed */}
          {files.map((file) => {
            const FileIcon = getFileIcon(file.file.type);
            
            return (
              <div
                key={file.id}
                className={cn(
                  'flex items-center justify-between p-3 border rounded-lg',
                  file.error ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
                )}
              >
                <div className="flex items-center space-x-3 rtl:space-x-reverse flex-1 min-w-0">
                  {/* Preview or Icon */}
                  {showPreview && file.file.type.startsWith('image/') ? (
                    <img
                      src={file.preview}
                      alt="Preview"
                      className="w-8 h-8 object-cover rounded"
                    />
                  ) : (
                    <FileIcon className="w-4 h-4 text-gray-600" />
                  )}

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {file.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(file.file.size)}
                    </p>
                    {file.error && (
                      <p className="text-xs text-red-600 mt-1">{file.error}</p>
                    )}
                  </div>

                  {/* Status Indicator */}
                  <div className="flex items-center">
                    {file.uploading ? (
                      <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                    ) : file.error ? (
                      <AlertCircle className="w-4 h-4 text-red-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    )}
                  </div>
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => removeFile(file.id)}
                  className="ml-3 rtl:mr-3 rtl:ml-0 text-gray-400 hover:text-gray-600 transition-colors"
                  disabled={disabled}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}